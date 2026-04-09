import type { Driver } from 'neo4j-driver';

import {
  buildConfirmMatchQuery,
  buildCreateTransactionQuery,
  buildInvoicesForOrganizationQuery,
  buildStatementTransactionsQuery,
  buildTransactionByIdQuery,
  buildUpdateTransactionQuery,
} from './neo4j-queries';
import type { DynamoStatementStore } from './dynamo-statement-store';
import type { S3PdfService } from './s3-pdf-service';
import { toStatementMetadata } from './statement-metadata';
import type {
  ConfirmMatchResult,
  Invoice,
  StatementReviewResult,
  Transaction,
  TransactionRepository,
} from '../../shared/types';

const nodeProps = <T>(node: { properties: Record<string, unknown> }) => node.properties as unknown as T;

export class LiveTransactionRepository implements TransactionRepository {
  constructor(
    private readonly driver: Driver,
    private readonly statementStore: DynamoStatementStore,
    private readonly pdfService: S3PdfService,
  ) {}

  async getStatementReview(orgId: string, fileName: string): Promise<StatementReviewResult> {
    const session = this.driver.session();

    try {
      const [transactionsResult, statementRecord] = await Promise.all([
        session.run(buildStatementTransactionsQuery(), {
          orgId,
          fileName,
        }),
        this.statementStore.getStatementRecord(orgId, fileName),
      ]);

      const signedUrl =
        statementRecord ? await this.pdfService.getSignedUrl(statementRecord.s3_bucket, statementRecord.s3_key) : null;

      return {
        transactions: transactionsResult.records.map((record: { get: (key: string) => { properties: Record<string, unknown> } }) =>
          nodeProps<Transaction>(record.get('t')),
        ),
        metadata: statementRecord && signedUrl ? toStatementMetadata(statementRecord, signedUrl) : null,
        pdf:
          statementRecord && signedUrl
            ? {
                bucket: statementRecord.s3_bucket,
                key: statementRecord.s3_key,
                signedUrl,
              }
            : null,
      };
    } finally {
      await session.close();
    }
  }

  async getTransactionById(transactionId: string): Promise<Transaction | null> {
    const session = this.driver.session();

    try {
      const result = await session.run(buildTransactionByIdQuery(), {
        transactionId,
      });
      const record = result.records[0];
      return record ? nodeProps<Transaction>(record.get('t')) : null;
    } finally {
      await session.close();
    }
  }

  async createTransaction(input: Transaction): Promise<Transaction> {
    const session = this.driver.session();

    try {
      const result = await session.run(buildCreateTransactionQuery(), {
        properties: input,
      });
      return nodeProps<Transaction>(result.records[0].get('t'));
    } finally {
      await session.close();
    }
  }

  async updateTransaction(transactionId: string, patch: Partial<Transaction>): Promise<Transaction | null> {
    const session = this.driver.session();

    try {
      const { query, params } = buildUpdateTransactionQuery(transactionId, patch);
      const result = await session.run(query, params);
      const record = result.records[0];
      return record ? nodeProps<Transaction>(record.get('t')) : null;
    } finally {
      await session.close();
    }
  }

  async getInvoicesForOrganization(orgId: string): Promise<Invoice[]> {
    const session = this.driver.session();

    try {
      const result = await session.run(buildInvoicesForOrganizationQuery(), {
        orgId,
      });
      return result.records.map((record: { get: (key: string) => { properties: Record<string, unknown> } }) =>
        nodeProps<Invoice>(record.get('i')),
      );
    } finally {
      await session.close();
    }
  }

  async confirmMatch(
    transactionId: string,
    invoiceId: string,
    matchedScore: string,
  ): Promise<ConfirmMatchResult | null> {
    const session = this.driver.session();

    try {
      const result = await session.run(buildConfirmMatchQuery(), {
        transactionId,
        invoiceId,
        matchedScore,
      });
      const record = result.records[0];

      if (!record) {
        return null;
      }

      return {
        transaction: nodeProps<Transaction>(record.get('t')),
        invoice: nodeProps<Invoice>(record.get('i')),
      };
    } finally {
      await session.close();
    }
  }
}
