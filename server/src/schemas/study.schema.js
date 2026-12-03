import { z } from 'zod';
import {
  colorSchema,
  optionalDateOnly,
  optionalId,
  optionalText,
  requiredText,
} from './common.schema.js';

export const createSubjectSchema = z
  .object({
    name: requiredText(120),
    description: optionalText(4000),
    color: colorSchema.default('#0f766e'),
    examDate: optionalDateOnly,
    weeklyTargetMinutes: z
      .number()
      .int()
      .min(0)
      .max(10_080, 'A week only has 10,080 minutes.')
      .nullable()
      .optional(),
  })
  .strict();

export const updateSubjectSchema = createSubjectSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const createTopicSchema = z
  .object({
    title: requiredText(200),
    targetMinutes: z.number().int().min(0).max(100_000).nullable().optional(),
    sortOrder: z.number().int().min(0).max(9999).default(0),
    isCompleted: z.boolean().default(false),
  })
  .strict();

export const updateTopicSchema = z
  .object({
    title: requiredText(200).optional(),
    targetMinutes: z.number().int().min(0).max(100_000).nullable().optional(),
    sortOrder: z.number().int().min(0).max(9999).optional(),
    isCompleted: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const createStudySessionSchema = z
  .object({
    subjectId: z.string().min(1, 'Choose a subject.'),
    topicId: optionalId,
    studiedOn: z.string().min(1, 'Choose a date.'),
    durationMinutes: z
      .number()
      .int()
      .min(1, 'Study for at least one minute.')
      .max(1440, 'A session cannot exceed 24 hours.'),
    notes: optionalText(4000),
  })
  .strict();

export const updateStudySessionSchema = createStudySessionSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one change.',
  });

export const studySessionQuerySchema = z
  .object({
    from: z.string().optional(),
    to: z.string().optional(),
    subjectId: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(500).default(100),
  })
  .partial();
