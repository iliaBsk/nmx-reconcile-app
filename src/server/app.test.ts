// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';

import { createMaintenanceService } from './services/maintenance-service';
import type {
  Invoice,
  StatementMetadata,
  Transaction,
  TransactionRepository,
} from '../shared/types';

class InMemoryRepository implements TransactionRepository {
  constructor(
    public transactions: Transaction[],
    public invoices: Invoice[],
    private metadata: StatementMetadata | null,
  ) {}

  async getStatementReview(orgId: string, fileName: string) {
    return {
      metadata: this.metadata,
      transactions: this.transactions.filter(
        (transaction) => transaction.organization_id === orgId && transaction.file_name === fileName,
      ),
      pdf: this.metadata?.pdf ?? null,
    };
  }

  async getTransactionById(transactionId: string) {
    return this.transactions.find((transaction) => transaction.id === transactionId) ?? null;
  }

  async createTransaction(input: Transaction) {
    this.transactions.push(input);
    return input;
  }

  async updateTransaction(transactionId: string, patch: Partial<Transaction>) {
    const current = this.transactions.find((transaction) => transaction.id === transactionId);

    if (!current) {
      return null;
    }

    Object.assign(current, patch);
    return current;
  }

  async getInvoicesForOrganization(orgId: string) {
    return this.invoices.filter((invoice) => invoice.organization_id === orgId);
  }

  async confirmMatch(transactionId: string, invoiceId: string, matchedScore: string) {
    const transaction = this.transactions.find((entry) => entry.id === transactionId) ?? null;
    const invoice = this.invoices.find((entry) => entry.id === invoiceId) ?? null;

    if (!transaction || !invoice) {
      return null;
    }

    transaction.matched = invoice.id;
    transaction.matched_score = matchedScore;
    invoice.matched = transaction.id;

    return { transaction, invoice };
  }
}

const baseTransaction: Transaction = {
  id: 'txn-1',
  organization_id: 'org-1',
  file_name: 'statement.pdf',
  file_id: 'file-1',
  name: 'OpenAI',
  description: 'OPENAI *CHATGPT SUBSCR',
  category: 'Software & Subscriptions',
  date: '2025-01-14',
  deposit: 0,
  withdrawal: 20,
  bank_name: 'svb',
  account_number: 'x7800',
  misc: '',
  matched: '',
  matched_score: '',
  answer: '',
  question: '',
  r_d_eligible: true,
  r_d_reasoning: '',
  r_d_confidence: 0.6,
};

const baseInvoice: Invoice = {
  id: 'inv-1',
  organization_id: 'org-1',
  invoice_id: 'INV-1',
  name: 'OpenAI',
  vendor_name: 'OpenAI',
  summary: 'ChatGPT subscription',
  category: 'Software & Subscriptions',
  date: '2025-01-14',
  due_date: '2025-01-14',
  total: 20,
  subtotal: 20,
  currency: 'USD',
  file_name: 'invoice.pdf',
  file_id: 'inv-file-1',
  employee: '',
  income: false,
  matched: '',
};

describe('createMaintenanceService', () => {
  let repository: InMemoryRepository;

  beforeEach(() => {
    repository = new InMemoryRepository(
      [{ ...baseTransaction }],
      [{ ...baseInvoice }],
      {
        org_id: 'org-1',
        file_name: 'statement.pdf',
        file_id: 'file-1',
        pdf: {
          bucket: 'bucket',
          key: 'statement.pdf',
          signedUrl: 'https://example.com/signed.pdf',
        },
      },
    );
  });

  it('returns statement review data scoped by org and file name', async () => {
    const service = createMaintenanceService({
      repository,
    });

    const response = await service.getStatementReview('org-1', 'statement.pdf');

    expect(response.transactions).toHaveLength(1);
    expect(response.transactions[0].id).toBe('txn-1');
    expect(response.metadata?.file_name).toBe('statement.pdf');
    expect(response.pdf?.signedUrl).toContain('signed.pdf');
  });

  it('rejects confirm-match when invoice and transaction belong to different organizations', async () => {
    repository.invoices[0] = { ...baseInvoice, id: 'inv-2', organization_id: 'org-2' };

    const service = createMaintenanceService({
      repository,
    });

    await expect(service.confirmMatch('txn-1', 'inv-2')).rejects.toThrow('organization');
  });
});
