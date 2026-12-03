import {
  createGoal,
  deleteGoal,
  getGoal,
  listGoals,
  updateGoal,
} from '../services/goals.service.js';

export async function list(req, res) {
  res.json({ data: await listGoals(req.user.id, req.validatedQuery) });
}

export async function detail(req, res) {
  res.json({ data: await getGoal(req.user.id, req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createGoal(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({ data: await updateGoal(req.user.id, req.params.id, req.body) });
}

export async function remove(req, res) {
  await deleteGoal(req.user.id, req.params.id);
  res.status(204).end();
}
