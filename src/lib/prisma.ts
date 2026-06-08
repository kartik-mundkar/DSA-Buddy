// Singleton Prisma client.
// Prisma 7 uses driver adapters — here the node-postgres adapter (`@prisma/adapter-pg`)
// connected via the pooled Neon connection string in DATABASE_URL.
// A global cache prevents exhausting connections during Next.js hot-reload in dev.

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Pool options are forwarded to pg.Pool. Keeping idle connections alive avoids
// paying a fresh TLS handshake to Neon on every request — the main source of the
// multi-second latency variance (a cold connection costs ~1s+; a warm one ~0).
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 0, // never auto-close idle clients (keep them warm)
  keepAlive: true,
  connectionTimeoutMillis: 10_000,
});

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
