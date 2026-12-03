import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  categoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from '../schemas/categories.schema.js';
import {
  create,
  list,
  remove,
  update,
} from '../controllers/categories.controller.js';

export const categoriesRouter = Router();

categoriesRouter.use(attachLocalUser);
categoriesRouter.get('/', validateQuery(categoryQuerySchema), list);
categoriesRouter.post('/', validateBody(createCategorySchema), create);
categoriesRouter.patch('/:id', validateBody(updateCategorySchema), update);
categoriesRouter.delete('/:id', remove);
