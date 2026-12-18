import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { enableAppLogin } from "../src/db/app-role";

async function main() {
  const { MIGRATION_DATABASE_URL: ownerUrl, DATABASE_URL: appUrl } = process.env;
  if (!ownerUrl || !appUrl) throw new Error("Set MIGRATION_DATABASE_URL and DATABASE_URL");
  const pool = new Pool({ connectionString: ownerUrl });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
    await enableAppLogin(ownerUrl, appUrl);
    process.stdout.write("Migrations applied\n");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Migration failed: ${String(error)}\n`);
  process.exit(1);
});
