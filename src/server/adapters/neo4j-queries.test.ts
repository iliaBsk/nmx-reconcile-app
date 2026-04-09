// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  buildConfirmMatchQuery,
  buildCreateTransactionQuery,
  buildStatementTransactionsQuery,
  buildUpdateTransactionQuery,
} from './neo4j-queries';

describe('neo4j query builders', () => {
  it('builds the statement review query using organization and file filters', () => {
    const query = buildStatementTransactionsQuery();

    expect(query).toContain('MATCH (t:Transaction {organization_id: $orgId, file_name: $fileName})');
    expect(query).toContain('ORDER BY t.date, t.id');
  });

  it('builds an update query only for allowed editable fields', () => {
    const { query, params } = buildUpdateTransactionQuery('txn-1', {
      description: 'Updated',
      matched: 'should-not-be-written',
      deposit: 0,
      withdrawal: 12,
    });

    expect(query).toContain('MATCH (t:Transaction {id: $transactionId})');
    expect(query).toContain('SET t.description = $description');
    expect(query).toContain('SET t.deposit = $deposit');
    expect(query).toContain('SET t.withdrawal = $withdrawal');
    expect(query).not.toContain('matched');
    expect(params).toEqual({
      transactionId: 'txn-1',
      description: 'Updated',
      deposit: 0,
      withdrawal: 12,
    });
  });

  it('builds the reciprocal confirm-match mutation', () => {
    const query = buildConfirmMatchQuery();

    expect(query).toContain('MATCH (t:Transaction {id: $transactionId})');
    expect(query).toContain('MATCH (i:Invoice {id: $invoiceId})');
    expect(query).toContain('SET t.matched = i.id');
    expect(query).toContain('SET i.matched = t.id');
    expect(query).toContain('SET t.matched_score = $matchedScore');
  });

  it('builds the create transaction mutation with a direct property map', () => {
    const query = buildCreateTransactionQuery();

    expect(query).toContain('CREATE (t:Transaction $properties)');
    expect(query).toContain('RETURN t');
  });
});
