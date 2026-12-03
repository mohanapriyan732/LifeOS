import {
  createSubject,
  createSession,
  createTopic,
  deleteSession,
  deleteSubject,
  deleteTopic,
  getSubject,
  listSessions,
  listSubjects,
  studySummary,
  updateSession,
  updateSubject,
  updateTopic,
} from '../services/study.service.js';

export async function subjects(req, res) {
  res.json({ data: await listSubjects(req.user.id) });
}

export async function subjectDetail(req, res) {
  res.json({ data: await getSubject(req.user.id, req.params.id) });
}

export async function createSubjectHandler(req, res) {
  res.status(201).json({ data: await createSubject(req.user.id, req.body) });
}

export async function updateSubjectHandler(req, res) {
  res.json({
    data: await updateSubject(req.user.id, req.params.id, req.body),
  });
}

export async function removeSubject(req, res) {
  await deleteSubject(req.user.id, req.params.id);
  res.status(204).end();
}

export async function createTopicHandler(req, res) {
  res.status(201).json({
    data: await createTopic(req.user.id, req.params.id, req.body),
  });
}

export async function updateTopicHandler(req, res) {
  res.json({ data: await updateTopic(req.user.id, req.params.id, req.body) });
}

export async function removeTopic(req, res) {
  await deleteTopic(req.user.id, req.params.id);
  res.status(204).end();
}

export async function sessions(req, res) {
  res.json({ data: await listSessions(req.user.id, req.validatedQuery) });
}

export async function createSessionHandler(req, res) {
  res.status(201).json({ data: await createSession(req.user.id, req.body) });
}

export async function updateSessionHandler(req, res) {
  res.json({ data: await updateSession(req.user.id, req.params.id, req.body) });
}

export async function removeSession(req, res) {
  await deleteSession(req.user.id, req.params.id);
  res.status(204).end();
}

export async function summary(req, res) {
  res.json({ data: await studySummary(req.user.id) });
}
