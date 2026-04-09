// @vitest-environment node
import { describe, expect, it } from 'vitest';

import type { Invoice, Transaction } from '../../shared/types';
import { rankInvoiceCandidates } from './matching';

const transaction: Transaction = {
  id: 'txn-1',
  organization_id: 'org-1',
  file_name: 'statement.pdf',
  file_id: 'file-1',
  name: 'OPENAI *CHATGPT SUBSCR SAN FRANCISCO CA MCC: 5734 MERCHANT ZIP:',
  description: 'OPENAI *CHATGPT SUBSCR SAN FRANCISCO CA MCC: 5734 MERCHANT ZIP:',
  category: 'Software & Subscriptions',
  date: '2025-01-14',
  deposit: 0,
  withdrawal: 20,
  bank_name: 'silicon valley bank',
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

const invoices: Invoice[] = [
  {
    id: 'inv-best',
    organization_id: 'org-1',
    invoice_id: 'INV-OPENAI',
    name: 'OpenAI',
    vendor_name: 'OpenAI',
    summary: 'ChatGPT subscription for January',
    category: 'Software & Subscriptions',
    date: '2025-01-14',
    due_date: '2025-01-14',
    total: 20,
    subtotal: 20,
    currency: 'USD',
    file_name: 'openai.pdf',
    file_id: 'invoice-file-1',
    employee: '',
    income: false,
    matched: '',
  },
  {
    id: 'inv-mid',
    organization_id: 'org-1',
    invoice_id: 'INV-ALT',
    name: 'AI Services LLC',
    vendor_name: 'AI Services LLC',
    summary: 'Subscription service invoice',
    category: 'Software & Subscriptions',
    date: '2025-01-20',
    due_date: '2025-01-22',
    total: 20,
    subtotal: 20,
    currency: 'USD',
    file_name: 'alt.pdf',
    file_id: 'invoice-file-2',
    employee: '',
    income: false,
    matched: '',
  },
  {
    id: 'inv-weak',
    organization_id: 'org-1',
    invoice_id: 'INV-WEAK',
    name: 'DoorDash',
    vendor_name: 'DoorDash',
    summary: 'Food delivery expense',
    category: 'Meals & Entertainment',
    date: '2025-02-14',
    due_date: '2025-02-20',
    total: 17.93,
    subtotal: 17.93,
    currency: 'USD',
    file_name: 'dd.pdf',
    file_id: 'invoice-file-3',
    employee: '',
    income: false,
    matched: '',
  },
  {
    id: 'inv-ignore',
    organization_id: 'org-1',
    invoice_id: 'INV-IGNORE',
    name: 'Already Matched',
    vendor_name: 'OpenAI',
    summary: 'Existing match',
    category: 'Software & Subscriptions',
    date: '2025-01-14',
    due_date: '2025-01-14',
    total: 20,
    subtotal: 20,
    currency: 'USD',
    file_name: 'ignore.pdf',
    file_id: 'invoice-file-4',
    employee: '',
    income: false,
    matched: 'txn-other',
  },
];

describe('rankInvoiceCandidates', () => {
  it('returns the top three candidates ordered by strongest heuristic match', () => {
    const candidates = rankInvoiceCandidates(transaction, invoices);

    expect(candidates).toHaveLength(3);
    expect(candidates[0]?.invoice.id).toBe('inv-best');
    expect(candidates[0]?.score).toBeGreaterThan(candidates[1]?.score ?? 0);
    expect(candidates[1]?.score).toBeGreaterThan(candidates[2]?.score ?? 0);
    expect(candidates[0]?.explanation).toContain('amount');
    expect(candidates[0]?.explanation).toContain('vendor');
    expect(candidates.map((candidate: { invoice: Invoice }) => candidate.invoice.id)).not.toContain('inv-ignore');
  });
});
