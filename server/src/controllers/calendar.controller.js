import { getCalendar } from '../services/calendar.service.js';

export async function show(req, res) {
  res.json({ data: await getCalendar(req.user.id, req.validatedQuery) });
}
