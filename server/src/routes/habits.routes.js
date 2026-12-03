import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createHabitSchema,
  habitQuerySchema,
  toggleHabitSchema,
  updateHabitSchema,
} from '../schemas/habits.schema.js';
import {
  create,
  list,
  remove,
  summary,
  toggle,
  update,
} from '../controllers/habits.controller.js';

export const habitsRouter = Router();

habitsRouter.use(attachLocalUser);
habitsRouter.get('/', validateQuery(habitQuerySchema), list);
habitsRouter.get('/summary', summary);
habitsRouter.post('/', validateBody(createHabitSchema), create);
habitsRouter.patch('/:id', validateBody(updateHabitSchema), update);
habitsRouter.post('/:id/toggle', validateBody(toggleHabitSchema), toggle);
habitsRouter.delete('/:id', remove);
