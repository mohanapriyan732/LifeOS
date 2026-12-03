import { Router } from 'express';
import { healthRouter } from './health.routes.js';
import { settingsRouter } from './settings.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/settings', settingsRouter);
