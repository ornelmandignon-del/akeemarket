import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

const db = path.join("prisma", "test_market.db");
for (const file of [db, `${db}-journal`]) rmSync(file, { force: true });

execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
  env: { ...process.env, AKEE_DATABASE_URL: "file:./test_market.db" },
});
