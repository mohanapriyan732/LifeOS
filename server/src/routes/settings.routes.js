import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody } from '../middleware/validate.js';
import { updateSettingsSchema } from '../schemas/settings.schema.js';
import {
  getSettings,
  updateSettings,
} from '../controllers/settings.controller.js';

export const settingsRouter = Router();

settingsRouter.use(attachLocalUser);
settingsRouter.get('/', getSettings);
settingsRouter.patch('/', validateBody(updateSettingsSchema), updateSettings);
