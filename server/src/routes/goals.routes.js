import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createGoalSchema,
  goalQuerySchema,
  updateGoalSchema,
} from '../schemas/goals.schema.js';
import {
  create,
  detail,
  list,
  remove,
  update,
} from '../controllers/goals.controller.js';

export const goalsRouter = Router();

goalsRouter.use(attachLocalUser);
goalsRouter.get('/', validateQuery(goalQuerySchema), list);
goalsRouter.get('/:id', detail);
goalsRouter.post('/', validateBody(createGoalSchema), create);
goalsRouter.patch('/:id', validateBody(updateGoalSchema), update);
goalsRouter.delete('/:id', remove);
