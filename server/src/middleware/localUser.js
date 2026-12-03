import { AppError } from '../utils/AppError.js';
import { prisma } from '../db/prisma.js';
import { env } from '../config/env.js';

/**
 * Phase A has a single local account, so every request resolves to that user.
 * When real authentication is added, this middleware is replaced by session
 * verification. Services already receive a userId and scope every query by it.
 */
export async function attachLocalUser(req, res, next) {
  const user = await prisma.user.findUnique({
    where: { email: env.LOCAL_USER_EMAIL },
  });

  if (!user) {
    throw new AppError(
      500,
      'LOCAL_USER_MISSING',
      'The local account is missing. Run "npm run db:seed" to create it.',
    );
  }

  req.user = user;
  next();
}
