import { z } from 'zod';
import {
  optionalId,
  optionalSearch,
  requiredText,
} from './common.schema.js';

export const createNoteSchema = z
  .object({
    title: requiredText(200),
    content: z.string().max(50_000, 'Keep notes under 50,000 characters.').default(''),
    categoryId: optionalId,
    isPinned: z.boolean().default(false),
  })
  .strict();

export const updateNoteSchema = createNoteSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const noteQuerySchema = z
  .object({
    search: optionalSearch,
    categoryId: z.string().min(1).optional(),
    pinned: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  })
  .partial();
