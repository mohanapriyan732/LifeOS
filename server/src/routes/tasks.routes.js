import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createTaskSchema,
  taskQuerySchema,
  updateTaskSchema,
} from '../schemas/tasks.schema.js';
import {
  create,
  detail,
  list,
  remove,
  summary,
  update,
} from '../controllers/tasks.controller.js';

export const tasksRouter = Router();

tasksRouter.use(attachLocalUser);
tasksRouter.get('/', validateQuery(taskQuerySchema), list);
tasksRouter.get('/summary', summary);
tasksRouter.get('/:id', detail);
tasksRouter.post('/', validateBody(createTaskSchema), create);
tasksRouter.patch('/:id', validateBody(updateTaskSchema), update);
tasksRouter.delete('/:id', remove);
