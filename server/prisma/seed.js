import { prisma } from '../src/db/prisma.js';
import { env } from '../src/config/env.js';
import { seedDatabase } from './seed-data.js';

try {
  const { user, categoryCount } = await seedDatabase(prisma);
  console.log(`Seeded local account: ${user.name} <${user.email}>`);
  console.log(`Default categories ready: ${categoryCount}`);
} catch (error) {
  console.error('Seeding failed.');
  console.error(error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
