import type { Invoice, MatchCandidate, PdfInfo, StatementMetadata, Transaction } from '@/shared/types';

type StatementReviewResponse = {
  statement: StatementMetadata | null;
  transactions: Transaction[];
  pdf: PdfInfo | null;
};

type MatchCandidatesResponse = {
  candidates: MatchCandidate[];
};

type ConfirmMatchResponse = {
  transaction: Pick<Transaction, 'id' | 'matched'>;
  invoice: Pick<Invoice, 'id' | 'matched'>;
};

const jsonFetch = async <T>(input: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error ?? 'Request failed');
  }

  return payload as T;
};

export const api = {
  getStatementReview(orgId: string, fileName: string) {
    return jsonFetch<StatementReviewResponse>(
      `/api/statements/review?orgId=${encodeURIComponent(orgId)}&fileName=${encodeURIComponent(fileName)}`,
    );
  },

  updateTransaction(transactionId: string, patch: Partial<Transaction>) {
    return jsonFetch<Transaction>(`/api/transactions/${transactionId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  },

  createTransaction(payload: Partial<Transaction> & {
    organization_id: string;
    file_name: string;
    date: string;
    description: string;
    category: string;
    deposit: number;
    withdrawal: number;
    bank_name: string;
    account_number: string;
    misc: string;
    name: string;
  }) {
    return jsonFetch<Transaction>('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMatchCandidates(transactionId: string) {
    return jsonFetch<MatchCandidatesResponse>(`/api/transactions/${transactionId}/match-candidates`);
  },

  confirmMatch(transactionId: string, invoiceId: string) {
    return jsonFetch<ConfirmMatchResponse>(`/api/transactions/${transactionId}/confirm-match`, {
      method: 'POST',
      body: JSON.stringify({ invoiceId }),
    });
  },
};
