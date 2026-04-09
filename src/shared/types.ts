export type Transaction = {
  id: string;
  organization_id: string;
  file_name: string;
  file_id: string;
  name: string;
  description: string;
  category: string;
  date: string;
  deposit: number;
  withdrawal: number;
  bank_name: string;
  account_number: string;
  misc: string;
  matched: string;
  matched_score: string;
  answer: string;
  question: string;
  r_d_eligible: boolean;
  r_d_reasoning: string;
  r_d_confidence: number;
  year?: string;
  date_obj?: {
    year: number;
    month: number;
    day: number;
  };
  user_defined_r_d?: string;
};

export type Invoice = {
  id: string;
  organization_id: string;
  invoice_id: string;
  name: string;
  vendor_name: string;
  summary: string;
  category: string;
  date: string;
  due_date: string;
  total: number;
  subtotal: number;
  currency: string;
  file_name: string;
  file_id: string;
  employee: string;
  income: boolean;
  matched: string;
};

export type PdfInfo = {
  bucket: string;
  key: string;
  signedUrl: string;
};

export type StatementMetadata = {
  org_id: string;
  file_name: string;
  file_id: string;
  pdf: PdfInfo | null;
};

export type MatchCandidate = {
  invoice: Invoice;
  score: number;
  explanation: string;
  breakdown: Record<string, number | boolean>;
};

export type StatementReviewResult = {
  metadata: StatementMetadata | null;
  transactions: Transaction[];
  pdf: PdfInfo | null;
};

export type ConfirmMatchResult = {
  transaction: Transaction;
  invoice: Invoice;
};

export interface TransactionRepository {
  getStatementReview(orgId: string, fileName: string): Promise<StatementReviewResult>;
  getTransactionById(transactionId: string): Promise<Transaction | null>;
  createTransaction(input: Transaction): Promise<Transaction>;
  updateTransaction(transactionId: string, patch: Partial<Transaction>): Promise<Transaction | null>;
  getInvoicesForOrganization(orgId: string): Promise<Invoice[]>;
  confirmMatch(
    transactionId: string,
    invoiceId: string,
    matchedScore: string,
  ): Promise<ConfirmMatchResult | null>;
}
