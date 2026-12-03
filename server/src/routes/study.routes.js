import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  createStudySessionSchema,
  createSubjectSchema,
  createTopicSchema,
  studySessionQuerySchema,
  updateStudySessionSchema,
  updateSubjectSchema,
  updateTopicSchema,
} from '../schemas/study.schema.js';
import {
  createSessionHandler,
  createSubjectHandler,
  createTopicHandler,
  removeSession,
  removeSubject,
  removeTopic,
  sessions,
  subjectDetail,
  subjects,
  summary,
  updateSessionHandler,
  updateSubjectHandler,
  updateTopicHandler,
} from '../controllers/study.controller.js';

export const studyRouter = Router();

studyRouter.use(attachLocalUser);

studyRouter.get('/subjects', subjects);
studyRouter.get('/subjects/:id', subjectDetail);
studyRouter.post('/subjects', validateBody(createSubjectSchema), createSubjectHandler);
studyRouter.patch(
  '/subjects/:id',
  validateBody(updateSubjectSchema),
  updateSubjectHandler,
);
studyRouter.delete('/subjects/:id', removeSubject);

studyRouter.post(
  '/subjects/:id/topics',
  validateBody(createTopicSchema),
  createTopicHandler,
);
studyRouter.patch('/topics/:id', validateBody(updateTopicSchema), updateTopicHandler);
studyRouter.delete('/topics/:id', removeTopic);

studyRouter.get('/sessions', validateQuery(studySessionQuerySchema), sessions);
studyRouter.post(
  '/sessions',
  validateBody(createStudySessionSchema),
  createSessionHandler,
);
studyRouter.patch(
  '/sessions/:id',
  validateBody(updateStudySessionSchema),
  updateSessionHandler,
);
studyRouter.delete('/sessions/:id', removeSession);

studyRouter.get('/summary', summary);
