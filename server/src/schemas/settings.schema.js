import { z } from 'zod';
import { DASHBOARD_SECTION_KEYS } from '../constants/settings.js';

const timezoneSchema = z
  .string()
  .trim()
  .min(1, 'Choose a time zone.')
  .max(64)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  }, 'Choose a valid time zone, for example Asia/Kolkata.');

const currencySchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Use a three-letter currency code, for example USD.')
  .refine((value) => {
    try {
      new Intl.NumberFormat('en', { style: 'currency', currency: value }).format(1);
      return true;
    } catch {
      return false;
    }
  }, 'That currency code is not supported.');

const dashboardSectionsSchema = z
  .object(
    Object.fromEntries(DASHBOARD_SECTION_KEYS.map((key) => [key, z.boolean()])),
  )
  .partial()
  .strict();

export const updateSettingsSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(1, 'Enter your name.')
      .max(80, 'Keep your name under 80 characters.')
      .optional(),
    currency: currencySchema.optional(),
    timezone: timezoneSchema.optional(),
    weekStartsOn: z.union([z.literal(0), z.literal(1)]).optional(),
    dashboardSections: dashboardSectionsSchema.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one setting to update.',
  });
