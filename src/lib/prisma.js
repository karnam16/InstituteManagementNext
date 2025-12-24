import { PrismaClient } from "@prisma/client";

const globalForPrisma = global;

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ["query"],
  });

// Pass DATABASE_URL to PrismaClient for Prisma v7
if (!globalForPrisma.prisma) {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    // Force the connection URL for migrations
    process.env.DATABASE_URL = databaseUrl;
  }
}

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}