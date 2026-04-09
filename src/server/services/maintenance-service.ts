import { v4 as uuidv4 } from 'uuid';

import { rankInvoiceCandidates } from '../domain/matching';
import {
  createTransactionInputSchema,
  updateTransactionInputSchema,
} from '../domain/validation';
import type {
  MatchCandidate,
  StatementReviewResult,
  Transaction,
  TransactionRepository,
} from '../../shared/types';

type CreateMaintenanceServiceOptions = {
  repository: TransactionRepository;
};

const buildDateObject = (date: string) => {
  const parsed = new Date(date);

  return {
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth() + 1,
    day: parsed.getUTCDate(),
  };
};

export const createMaintenanceService = ({ repository }: CreateMaintenanceServiceOptions) => ({
  async getStatementReview(orgId: string, fileName: string): Promise<StatementReviewResult> {
    return repository.getStatementReview(orgId, fileName);
  },

  async getTransaction(transactionId: string) {
    return repository.getTransactionById(transactionId);
  },

  async createTransaction(payload: Record<string, unknown>): Promise<Transaction> {
    const input = createTransactionInputSchema.parse(payload);
    const transaction: Transaction = {
      id: uuidv4(),
      file_id: '',
      ...input,
      year: input.date.slice(0, 4),
      date_obj: buildDateObject(input.date),
    };

    return repository.createTransaction(transaction);
  },

  async updateTransaction(transactionId: string, payload: Record<string, unknown>) {
    const patch = updateTransactionInputSchema.parse(payload);
    const transaction = await repository.updateTransaction(transactionId, patch);
    return transaction;
  },

  async getMatchCandidates(transactionId: string): Promise<MatchCandidate[]> {
    const transaction = await repository.getTransactionById(transactionId);

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const invoices = await repository.getInvoicesForOrganization(transaction.organization_id);
    return rankInvoiceCandidates(transaction, invoices);
  },

  async confirmMatch(transactionId: string, invoiceId: string) {
    const transaction = await repository.getTransactionById(transactionId);

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const invoices = await repository.getInvoicesForOrganization(transaction.organization_id);
    const invoice = invoices.find((entry: { id: string }) => entry.id === invoiceId) ?? null;

    if (!invoice) {
      throw new Error('Invoice does not belong to the same organization');
    }

    const candidates = rankInvoiceCandidates(transaction, invoices);
    const candidate = candidates.find((entry: { invoice: { id: string } }) => entry.invoice.id === invoiceId);
    const matchedScore = JSON.stringify(
      candidate?.breakdown ?? {
        confirmed: true,
      },
    );

    const result = await repository.confirmMatch(transactionId, invoiceId, matchedScore);

    if (!result) {
      throw new Error('Unable to persist match');
    }

    return result;
  },
});

export type MaintenanceService = ReturnType<typeof createMaintenanceService>;
