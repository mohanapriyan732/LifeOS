import {
  adjustSavingsGoal,
  createSavingsGoal,
  createTransaction,
  deleteSavingsGoal,
  deleteTransaction,
  financeSummary,
  listSavingsGoals,
  listTransactions,
  updateSavingsGoal,
  updateTransaction,
} from '../services/finance.service.js';

export async function transactions(req, res) {
  res.json({ data: await listTransactions(req.user.id, req.validatedQuery) });
}

export async function createTransactionHandler(req, res) {
  res.status(201).json({ data: await createTransaction(req.user.id, req.body) });
}

export async function updateTransactionHandler(req, res) {
  res.json({
    data: await updateTransaction(req.user.id, req.params.id, req.body),
  });
}

export async function removeTransaction(req, res) {
  await deleteTransaction(req.user.id, req.params.id);
  res.status(204).end();
}

export async function summary(req, res) {
  res.json({ data: await financeSummary(req.user.id, req.validatedQuery) });
}

export async function savingsGoals(req, res) {
  res.json({ data: await listSavingsGoals(req.user.id) });
}

export async function createSavingsGoalHandler(req, res) {
  res.status(201).json({ data: await createSavingsGoal(req.user.id, req.body) });
}

export async function updateSavingsGoalHandler(req, res) {
  res.json({
    data: await updateSavingsGoal(req.user.id, req.params.id, req.body),
  });
}

export async function adjustSavingsGoalHandler(req, res) {
  res.json({
    data: await adjustSavingsGoal(req.user.id, req.params.id, req.body),
  });
}

export async function removeSavingsGoal(req, res) {
  await deleteSavingsGoal(req.user.id, req.params.id);
  res.status(204).end();
}
