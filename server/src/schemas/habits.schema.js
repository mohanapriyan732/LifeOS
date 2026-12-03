import { z } from 'zod';
import {
  colorSchema,
  habitFrequencySchema,
  optionalText,
  requiredText,
} from './common.schema.js';

export const createHabitSchema = z
  .object({
    name: requiredText(120),
    description: optionalText(2000),
    frequency: habitFrequencySchema.default('DAILY'),
    weeklyTarget: z
      .number()
      .int()
      .min(1, 'Choose at least one completion per week.')
      .max(7, 'A weekly target cannot exceed seven days.')
      .default(1),
    color: colorSchema.default('#0f766e'),
  })
  .strict();

export const updateHabitSchema = createHabitSchema
  .partial()
  .extend({ archived: z.boolean().optional() })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const habitQuerySchema = z
  .object({
    includeArchived: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
  })
  .partial();

export const toggleHabitSchema = z
  .object({
    date: z.string().min(1).optional(),
  })
  .strict();
