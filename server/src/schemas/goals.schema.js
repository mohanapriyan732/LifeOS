import { z } from 'zod';
import {
  goalStatusSchema,
  optionalDateOnly,
  optionalId,
  optionalSearch,
  optionalText,
  progressSchema,
  requiredText,
} from './common.schema.js';

export const createGoalSchema = z
  .object({
    title: requiredText(160),
    description: optionalText(4000),
    targetDate: optionalDateOnly,
    status: goalStatusSchema.default('ACTIVE'),
    progress: progressSchema.default(0),
    categoryId: optionalId,
  })
  .strict();

export const updateGoalSchema = createGoalSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const goalQuerySchema = z
  .object({
    status: goalStatusSchema.optional(),
    search: optionalSearch,
  })
  .partial();
