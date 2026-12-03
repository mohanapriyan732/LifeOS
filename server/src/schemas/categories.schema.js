import { z } from 'zod';
import { colorSchema, categoryTypeSchema, requiredText } from './common.schema.js';

export const createCategorySchema = z
  .object({
    type: categoryTypeSchema,
    name: requiredText(60),
    color: colorSchema.default('#64748b'),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    name: requiredText(60).optional(),
    color: colorSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const categoryQuerySchema = z
  .object({
    type: categoryTypeSchema.optional(),
  })
  .partial();
