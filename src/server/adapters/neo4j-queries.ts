import type { Transaction } from '../../shared/types';

const EDITABLE_FIELDS = [
  'date',
  'description',
  'category',
  'deposit',
  'withdrawal',
  'bank_name',
  'account_number',
  'misc',
  'name',
  'answer',
  'question',
  'r_d_eligible',
  'r_d_reasoning',
  'r_d_confidence',
  'user_defined_r_d',
] as const;

export const buildStatementTransactionsQuery = () => `
MATCH (t:Transaction {organization_id: $orgId, file_name: $fileName})
RETURN t
ORDER BY t.date, t.id
`;

export const buildCreateTransactionQuery = () => `
CREATE (t:Transaction $properties)
RETURN t
`;

export const buildUpdateTransactionQuery = (
  transactionId: string,
  patch: Partial<Transaction> & Record<string, unknown>,
) => {
  const filteredEntries = Object.entries(patch).filter(([key, value]) => {
    return EDITABLE_FIELDS.includes(key as (typeof EDITABLE_FIELDS)[number]) && value !== undefined;
  });
  const setClauses = filteredEntries.map(([key]) => `SET t.${key} = $${key}`).join('\n');

  return {
    query: `
MATCH (t:Transaction {id: $transactionId})
${setClauses}
RETURN t
`,
    params: {
      transactionId,
      ...Object.fromEntries(filteredEntries),
    },
  };
};

export const buildInvoicesForOrganizationQuery = () => `
MATCH (i:Invoice {organization_id: $orgId})
RETURN i
`;

export const buildTransactionByIdQuery = () => `
MATCH (t:Transaction {id: $transactionId})
RETURN t
`;

export const buildConfirmMatchQuery = () => `
MATCH (t:Transaction {id: $transactionId})
MATCH (i:Invoice {id: $invoiceId})
SET t.matched = i.id
SET i.matched = t.id
SET t.matched_score = $matchedScore
RETURN t, i
`;
