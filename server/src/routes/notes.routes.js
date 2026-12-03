import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createNoteSchema,
  noteQuerySchema,
  updateNoteSchema,
} from '../schemas/notes.schema.js';
import {
  create,
  detail,
  list,
  remove,
  update,
} from '../controllers/notes.controller.js';

export const notesRouter = Router();

notesRouter.use(attachLocalUser);
notesRouter.get('/', validateQuery(noteQuerySchema), list);
notesRouter.get('/:id', detail);
notesRouter.post('/', validateBody(createNoteSchema), create);
notesRouter.patch('/:id', validateBody(updateNoteSchema), update);
notesRouter.delete('/:id', remove);
