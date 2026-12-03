import {
  createCategory,
  deleteCategory,
  listCategories,
  updateCategory,
} from '../services/categories.service.js';

export async function list(req, res) {
  res.json({ data: await listCategories(req.user.id, req.validatedQuery) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createCategory(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({
    data: await updateCategory(req.user.id, req.params.id, req.body),
  });
}

export async function remove(req, res) {
  await deleteCategory(req.user.id, req.params.id);
  res.status(204).end();
}
