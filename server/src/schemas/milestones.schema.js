import { z } from 'zod';
import {
  optionalDateOnly,
  optionalId,
  optionalText,
  requiredText,
} from './common.schema.js';

export const createMilestoneSchema = z
  .object({
    title: requiredText(200),
    dueDate: optionalDateOnly,
    sortOrder: z.number().int().min(0).max(9999).default(0),
    isCompleted: z.boolean().default(false),
    goalId: optionalId,
    projectId: optionalId,
  })
  .strict()
  .refine((data) => Boolean(data.goalId) !== Boolean(data.projectId), {
    message: 'A milestone must belong to exactly one goal or project.',
  });

export const updateMilestoneSchema = z
  .object({
    title: requiredText(200).optional(),
    dueDate: optionalDateOnly,
    sortOrder: z.number().int().min(0).max(9999).optional(),
    isCompleted: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });
