import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // `tsx` runs the TypeScript seed directly. Invoked by `prisma db seed`
    // and automatically after `prisma migrate dev` / `migrate reset`.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations use the DIRECT (non-pooled) connection; the app runtime uses
    // the pooled DATABASE_URL via the driver adapter in src/lib/prisma.ts.
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
