import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody } from '../middleware/validate.js';
import {
  createMilestoneSchema,
  updateMilestoneSchema,
} from '../schemas/milestones.schema.js';
import {
  create,
  remove,
  update,
} from '../controllers/milestones.controller.js';

export const milestonesRouter = Router();

milestonesRouter.use(attachLocalUser);
milestonesRouter.post('/', validateBody(createMilestoneSchema), create);
milestonesRouter.patch('/:id', validateBody(updateMilestoneSchema), update);
milestonesRouter.delete('/:id', remove);
