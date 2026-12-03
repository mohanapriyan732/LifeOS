import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../services/projects.service.js';

export async function list(req, res) {
  res.json({ data: await listProjects(req.user.id, req.validatedQuery) });
}

export async function detail(req, res) {
  res.json({ data: await getProject(req.user.id, req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createProject(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({
    data: await updateProject(req.user.id, req.params.id, req.body),
  });
}

export async function remove(req, res) {
  await deleteProject(req.user.id, req.params.id);
  res.status(204).end();
}
