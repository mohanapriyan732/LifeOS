import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from '../services/notes.service.js';

export async function list(req, res) {
  res.json({ data: await listNotes(req.user.id, req.validatedQuery) });
}

export async function detail(req, res) {
  res.json({ data: await getNote(req.user.id, req.params.id) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createNote(req.user.id, req.body) });
}

export async function update(req, res) {
  res.json({ data: await updateNote(req.user.id, req.params.id, req.body) });
}

export async function remove(req, res) {
  await deleteNote(req.user.id, req.params.id);
  res.status(204).end();
}
