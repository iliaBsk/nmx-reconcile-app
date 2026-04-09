// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createTransactionInputSchema,
  updateTransactionInputSchema,
} from './validation';

describe('transaction validation', () => {
  it('rejects payloads when both deposit and withdrawal are positive', () => {
    const result = createTransactionInputSchema.safeParse({
      organization_id: 'org-1',
      file_name: 'statement.pdf',
      date: '2025-01-01',
      description: 'Conflict',
      category: 'Misc',
      deposit: 5,
      withdrawal: 5,
      bank_name: 'mercury',
      account_number: 'x9351',
      misc: '',
      name: 'Conflict',
    });

    expect(result.success).toBe(false);

    if (result.success) {
      throw new Error('Expected validation to fail');
    }

    expect(result.error.issues[0]?.message).toContain('Exactly one');
  });

  it('accepts a single-sided update payload', () => {
    const result = updateTransactionInputSchema.safeParse({
      description: 'Updated description',
      deposit: 0,
      withdrawal: 80,
    });

    expect(result.success).toBe(true);
  });
});
