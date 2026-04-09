import { z } from 'zod';

const amountRule = (deposit: number | undefined, withdrawal: number | undefined) => {
  const positiveCount = [deposit ?? 0, withdrawal ?? 0].filter((value) => value > 0).length;
  return positiveCount === 1;
};

export const createTransactionInputSchema = z
  .object({
    organization_id: z.string().min(1),
    file_name: z.string().min(1),
    date: z.string().min(1),
    description: z.string().min(1),
    category: z.string().min(1),
    deposit: z.number().min(0),
    withdrawal: z.number().min(0),
    bank_name: z.string().min(1),
    account_number: z.string().min(1),
    misc: z.string(),
    name: z.string().min(1),
    answer: z.string().default(''),
    question: z.string().default(''),
    r_d_eligible: z.boolean().default(false),
    r_d_reasoning: z.string().default(''),
    r_d_confidence: z.number().default(0),
    matched: z.string().default(''),
    matched_score: z.string().default(''),
  })
  .refine((payload) => amountRule(payload.deposit, payload.withdrawal), {
    message: 'Exactly one of deposit or withdrawal must be positive.',
    path: ['deposit'],
  });

export const updateTransactionInputSchema = z
  .object({
    date: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    deposit: z.number().min(0).optional(),
    withdrawal: z.number().min(0).optional(),
    bank_name: z.string().min(1).optional(),
    account_number: z.string().min(1).optional(),
    misc: z.string().optional(),
    name: z.string().min(1).optional(),
    answer: z.string().optional(),
    question: z.string().optional(),
    r_d_eligible: z.boolean().optional(),
    r_d_reasoning: z.string().optional(),
    r_d_confidence: z.number().optional(),
    user_defined_r_d: z.string().optional(),
  })
  .refine(
    (payload) => {
      if (payload.deposit === undefined && payload.withdrawal === undefined) {
        return true;
      }

      return amountRule(payload.deposit, payload.withdrawal);
    },
    {
      message: 'Exactly one of deposit or withdrawal must be positive.',
      path: ['deposit'],
    },
  );
