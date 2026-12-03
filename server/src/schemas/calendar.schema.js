import { z } from 'zod';

export const calendarQuerySchema = z.object({
  from: z.string().min(1, 'Choose a start date.'),
  to: z.string().min(1, 'Choose an end date.'),
});
