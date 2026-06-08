/**
 * Seed Postgres from the normalized SQLite database produced by the Python
 * pipeline (build_dsa_db.py -> normalize_db.py).
 *
 * Source : ../dsa_problems_normalized.db   (override with SEED_DB_PATH)
 * Target : the Postgres in DIRECT_URL / DATABASE_URL
 *
 * Idempotent: uses createMany({ skipDuplicates }) keyed on primary keys, so it
 * is safe to re-run. It is ADDITIVE — it never deletes, so existing user
 * progress (UserProblem) is never touched.
 *
 * Run:  npm run db:seed         (or automatically after `prisma migrate dev`)
 */
import "dotenv/config";
import path from "node:path";
import Database from "better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const SQLITE_PATH = path.resolve(
  process.cwd(),
  process.env.SEED_DB_PATH ?? "../dsa_problems_normalized.db",
);

const adapter = new PrismaPg({
  connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

/** Insert rows in chunks to stay well under Postgres' parameter limit. */
async function insertChunked<T>(
  label: string,
  rows: T[],
  insert: (chunk: T[]) => Promise<{ count: number }>,
  size = 1000,
) {
  let total = 0;
  for (let i = 0; i < rows.length; i += size) {
    const res = await insert(rows.slice(i, i + size));
    total += res.count;
  }
  console.log(`  ${label.padEnd(18)} ${total}/${rows.length} inserted`);
}

async function main() {
  console.log(`[seed] reading ${SQLITE_PATH}`);
  const sqlite = new Database(SQLITE_PATH, { readonly: true });

  const difficulties = sqlite
    .prepare("SELECT id, name FROM difficulties")
    .all() as { id: number; name: string }[];
  const companies = sqlite
    .prepare("SELECT id, name FROM companies")
    .all() as { id: number; name: string }[];
  const topics = sqlite
    .prepare("SELECT id, name FROM topics")
    .all() as { id: number; name: string }[];
  const problems = sqlite
    .prepare(
      `SELECT id, title,
              difficulty_id   AS difficultyId,
              acceptance_rate AS acceptanceRate,
              link
         FROM problems`,
    )
    .all() as {
    id: number;
    title: string;
    difficultyId: number | null;
    acceptanceRate: number | null;
    link: string | null;
  }[];
  const problemCompanies = sqlite
    .prepare(
      `SELECT problem_id AS problemId, company_id AS companyId, frequency
         FROM problem_companies`,
    )
    .all() as { problemId: number; companyId: number; frequency: number | null }[];
  const problemTopics = sqlite
    .prepare("SELECT problem_id AS problemId, topic_id AS topicId FROM problem_topics")
    .all() as { problemId: number; topicId: number }[];

  sqlite.close();

  console.log("[seed] inserting content (order respects foreign keys)");
  // Parents first, then problems, then the junction tables.
  await insertChunked("difficulties", difficulties, (d) =>
    prisma.difficulty.createMany({ data: d, skipDuplicates: true }),
  );
  await insertChunked("companies", companies, (d) =>
    prisma.company.createMany({ data: d, skipDuplicates: true }),
  );
  await insertChunked("topics", topics, (d) =>
    prisma.topic.createMany({ data: d, skipDuplicates: true }),
  );
  await insertChunked("problems", problems, (d) =>
    prisma.problem.createMany({ data: d, skipDuplicates: true }),
  );
  await insertChunked("problem_companies", problemCompanies, (d) =>
    prisma.problemCompany.createMany({ data: d, skipDuplicates: true }),
  );
  await insertChunked("problem_topics", problemTopics, (d) =>
    prisma.problemTopic.createMany({ data: d, skipDuplicates: true }),
  );

  console.log("[seed] done.");
}

main()
  .catch((e) => {
    console.error("[seed] failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
