import {
  getSettingsForUser,
  updateSettingsForUser,
} from '../services/settings.service.js';

export async function getSettings(req, res) {
  const data = await getSettingsForUser(req.user.id);
  res.json({ data });
}

export async function updateSettings(req, res) {
  const data = await updateSettingsForUser(req.user.id, req.body);
  res.json({ data });
}
