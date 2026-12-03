import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { show } from '../controllers/dashboard.controller.js';

export const dashboardRouter = Router();

dashboardRouter.use(attachLocalUser);
dashboardRouter.get('/', show);
