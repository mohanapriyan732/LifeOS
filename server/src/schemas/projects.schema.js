import { z } from 'zod';
import {
  optionalDateOnly,
  optionalId,
  optionalSearch,
  optionalText,
  prioritySchema,
  progressSchema,
  projectStatusSchema,
  requiredText,
} from './common.schema.js';

export const createProjectSchema = z
  .object({
    name: requiredText(160),
    description: optionalText(4000),
    notes: optionalText(10000),
    startDate: optionalDateOnly,
    deadline: optionalDateOnly,
    status: projectStatusSchema.default('ACTIVE'),
    priority: prioritySchema.default('MEDIUM'),
    progress: progressSchema.default(0),
    categoryId: optionalId,
  })
  .strict();

export const updateProjectSchema = createProjectSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const projectQuerySchema = z
  .object({
    status: projectStatusSchema.optional(),
    search: optionalSearch,
  })
  .partial();
