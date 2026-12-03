import { getDashboard } from '../services/dashboard.service.js';

export async function show(req, res) {
  res.json({ data: await getDashboard(req.user.id) });
}
