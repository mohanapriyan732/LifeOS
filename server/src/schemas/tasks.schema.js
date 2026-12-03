import { z } from 'zod';
import {
  optionalDateOnly,
  optionalId,
  optionalSearch,
  optionalText,
  prioritySchema,
  requiredText,
  taskStatusSchema,
} from './common.schema.js';

export const createTaskSchema = z
  .object({
    title: requiredText(200),
    description: optionalText(4000),
    dueDate: optionalDateOnly,
    priority: prioritySchema.default('MEDIUM'),
    status: taskStatusSchema.default('TODO'),
    categoryId: optionalId,
    projectId: optionalId,
  })
  .strict();

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const taskQuerySchema = z
  .object({
    view: z
      .enum(['all', 'today', 'upcoming', 'overdue', 'completed'])
      .default('all'),
    status: taskStatusSchema.optional(),
    priority: prioritySchema.optional(),
    categoryId: z.string().min(1).optional(),
    projectId: z.string().min(1).optional(),
    search: optionalSearch,
  })
  .partial();
