import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateQuery } from '../middleware/validate.js';
import { calendarQuerySchema } from '../schemas/calendar.schema.js';
import { show } from '../controllers/calendar.controller.js';

export const calendarRouter = Router();

calendarRouter.use(attachLocalUser);
calendarRouter.get('/', validateQuery(calendarQuerySchema), show);
