import {
  createHabit,
  deleteHabit,
  habitSummary,
  listHabits,
  toggleHabit,
  updateHabit,
} from '../services/habits.service.js';

export async function list(req, res) {
  res.json({ data: await listHabits(req.user.id, req.validatedQuery) });
}

export async function summary(req, res) {
  res.json({ data: await habitSummary(req.user.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createHabit(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({ data: await updateHabit(req.user.id, req.params.id, req.body) });
}

export async function remove(req, res) {
  await deleteHabit(req.user.id, req.params.id);
  res.status(204).end();
}

export async function toggle(req, res) {
  res.json({ data: await toggleHabit(req.user.id, req.params.id, req.body) });
}
