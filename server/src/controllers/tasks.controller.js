import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  taskSummary,
  updateTask,
} from '../services/tasks.service.js';

export async function list(req, res) {
  const data = await listTasks(req.user.id, req.validatedQuery);
  res.json({ data });
}

export async function summary(req, res) {
  res.json({ data: await taskSummary(req.user.id) });
}

export async function detail(req, res) {
  res.json({ data: await getTask(req.user.id, req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createTask(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({
    data: await updateTask(req.user.id, req.params.id, req.body),
  });
}

export async function remove(req, res) {
  await deleteTask(req.user.id, req.params.id);
  res.status(204).end();
}
