import {
  createMilestone,
  deleteMilestone,
  updateMilestone,
} from '../services/milestones.service.js';

export async function create(req, res) {
  res.status(201).json({
    data: await createMilestone(req.user.id, req.body),
  });
}

export async function update(req, res) {
  res.json({
    data: await updateMilestone(req.user.id, req.params.id, req.body),
  });
}

export async function remove(req, res) {
  await deleteMilestone(req.user.id, req.params.id);
  res.status(204).end();
}
