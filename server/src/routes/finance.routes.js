import { Router } from 'express';
import { attachLocalUser } from '../middleware/localUser.js';
import { validateBody, validateQuery } from '../middleware/validate.js';
import {
  adjustSavingsGoalSchema,
  createSavingsGoalSchema,
  createTransactionSchema,
  transactionQuerySchema,
  updateSavingsGoalSchema,
  updateTransactionSchema,
} from '../schemas/finance.schema.js';
import {
  adjustSavingsGoalHandler,
  createSavingsGoalHandler,
  createTransactionHandler,
  removeSavingsGoal,
  removeTransaction,
  savingsGoals,
  summary,
  transactions,
  updateSavingsGoalHandler,
  updateTransactionHandler,
} from '../controllers/finance.controller.js';

export const financeRouter = Router();

financeRouter.use(attachLocalUser);

financeRouter.get(
  '/transactions',
  validateQuery(transactionQuerySchema),
  transactions,
);
financeRouter.post(
  '/transactions',
  validateBody(createTransactionSchema),
  createTransactionHandler,
);
financeRouter.patch(
  '/transactions/:id',
  validateBody(updateTransactionSchema),
  updateTransactionHandler,
);
financeRouter.delete('/transactions/:id', removeTransaction);

financeRouter.get('/summary', validateQuery(transactionQuerySchema), summary);

financeRouter.get('/savings-goals', savingsGoals);
financeRouter.post(
  '/savings-goals',
  validateBody(createSavingsGoalSchema),
  createSavingsGoalHandler,
);
financeRouter.patch(
  '/savings-goals/:id',
  validateBody(updateSavingsGoalSchema),
  updateSavingsGoalHandler,
);
financeRouter.post(
  '/savings-goals/:id/adjust',
  validateBody(adjustSavingsGoalSchema),
  adjustSavingsGoalHandler,
);
financeRouter.delete('/savings-goals/:id', removeSavingsGoal);
