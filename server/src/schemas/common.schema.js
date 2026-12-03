import { z } from 'zod';
import { DATE_ONLY_PATTERN, isValidDateOnly } from '../utils/dates.js';

export const dateOnlySchema = z
  .string()
  .regex(DATE_ONLY_PATTERN, 'Use a date in YYYY-MM-DD format.')
  .refine(isValidDateOnly, 'Enter a valid calendar date.');

const nullableDateOnly = z.preprocess(
  (value) => (value === '' ? null : value),
  dateOnlySchema.nullable(),
);

export const optionalDateOnly = nullableDateOnly.optional();

export const requiredDateOnly = dateOnlySchema;

export const optionalText = (max = 2000) =>
  z
    .preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
      z.string().trim().max(max, `Keep this under ${max} characters.`).nullable(),
    )
    .optional();

export const requiredText = (max = 200) =>
  z
    .string()
    .trim()
    .min(1, 'This field is required.')
    .max(max, `Keep this under ${max} characters.`);

export const optionalId = z
  .preprocess(
    (value) => (value === '' ? null : value),
    z.string().min(1).nullable(),
  )
  .optional();

export const requiredId = z.string().min(1, 'Choose a valid record.');

export const optionalBoolean = z.boolean().optional();

export const progressSchema = z
  .number({ invalid_type_error: 'Enter a number.' })
  .int()
  .min(0, 'Progress cannot be below 0.')
  .max(100, 'Progress cannot exceed 100.');

export const positiveMoneyCents = z
  .number({ invalid_type_error: 'Enter an amount.' })
  .int()
  .positive('Amount must be greater than zero.')
  .max(1_000_000_000, 'That amount is too large.');

export const nonNegativeMoneyCents = z
  .number({ invalid_type_error: 'Enter an amount.' })
  .int()
  .min(0, 'Amount cannot be negative.')
  .max(1_000_000_000, 'That amount is too large.');

export const colorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour such as #0f766e.');

export const prioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);
export const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']);
export const projectStatusSchema = z.enum([
  'PLANNED',
  'ACTIVE',
  'ON_HOLD',
  'COMPLETED',
  'ARCHIVED',
]);
export const goalStatusSchema = z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']);
export const habitFrequencySchema = z.enum(['DAILY', 'WEEKLY']);
export const transactionTypeSchema = z.enum(['INCOME', 'EXPENSE']);
export const categoryTypeSchema = z.enum([
  'TASK',
  'TRANSACTION',
  'NOTE',
  'GOAL',
  'PROJECT',
]);

export const optionalSearch = z
  .string()
  .trim()
  .max(100, 'Search is too long.')
  .optional();
