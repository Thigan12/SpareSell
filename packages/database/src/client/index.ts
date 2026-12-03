import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

// Next.js workspace apps load their own env files. Also support the existing
// repository-root database configuration during local development.
if (process.env.NODE_ENV === 'development' && !process.env.DATABASE_URL && process.loadEnvFile) {
  const repositoryEnv = resolve(process.cwd(), '..', '..', '.env');
  if (existsSync(repositoryEnv)) process.loadEnvFile(repositoryEnv);
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
export * from '@prisma/client';
