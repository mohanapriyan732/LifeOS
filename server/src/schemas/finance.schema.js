import { z } from 'zod';
import {
  nonNegativeMoneyCents,
  optionalDateOnly,
  optionalId,
  optionalSearch,
  optionalText,
  positiveMoneyCents,
  requiredText,
  transactionTypeSchema,
} from './common.schema.js';

export const createTransactionSchema = z
  .object({
    type: transactionTypeSchema,
    amountCents: positiveMoneyCents,
    description: requiredText(200),
    occurredOn: z.string().min(1, 'Choose a date.'),
    categoryId: optionalId,
    notes: optionalText(4000),
  })
  .strict();

export const updateTransactionSchema = createTransactionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const transactionQuerySchema = z
  .object({
    from: z.string().optional(),
    to: z.string().optional(),
    type: transactionTypeSchema.optional(),
    categoryId: z.string().min(1).optional(),
    search: optionalSearch,
    limit: z.coerce.number().int().min(1).max(1000).default(200),
  })
  .partial();

export const createSavingsGoalSchema = z
  .object({
    name: requiredText(160),
    targetCents: positiveMoneyCents,
    savedCents: nonNegativeMoneyCents.default(0),
    targetDate: optionalDateOnly,
    note: optionalText(2000),
  })
  .strict();

export const updateSavingsGoalSchema = createSavingsGoalSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const adjustSavingsGoalSchema = z
  .object({
    mode: z.enum(['deposit', 'withdraw', 'set']),
    amountCents: nonNegativeMoneyCents,
  })
  .strict();
