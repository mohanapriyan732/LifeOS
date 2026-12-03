import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createProjectSchema,
  projectQuerySchema,
  updateProjectSchema,
} from '../schemas/projects.schema.js';
import {
  create,
  detail,
  list,
  remove,
  update,
} from '../controllers/projects.controller.js';

export const projectsRouter = Router();

projectsRouter.use(attachLocalUser);
projectsRouter.get('/', validateQuery(projectQuerySchema), list);
projectsRouter.get('/:id', detail);
projectsRouter.post('/', validateBody(createProjectSchema), create);
projectsRouter.patch('/:id', validateBody(updateProjectSchema), update);
projectsRouter.delete('/:id', remove);
