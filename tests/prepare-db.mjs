import { execSync } from "node:child_process";

// The tests use their own PostgreSQL database, never the working database.
const url =
  process.env.AKEE_TEST_DATABASE_URL ??
  "postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public";

execSync("npx prisma db push --force-reset --skip-generate", {
  stdio: "inherit",
  env: { ...process.env, AKEE_DATABASE_URL: url },
});
