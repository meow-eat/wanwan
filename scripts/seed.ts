import { authDeps } from "../src/features/auth/server/deps";
import { findUserByUsername, insertUser } from "../src/features/auth/server/repository";
import { hashSecret, newRecoveryCode } from "../src/features/auth/server/secrets";
import { seedSample } from "./seed-sample";

const demo = [
  { username: "demo", nickname: "Demo" },
  { username: "nook", nickname: "นุ๊ก" },
];
const PASSWORD = "password123";

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed is for development only");
  const { db } = authDeps();
  for (const person of demo) {
    if (await findUserByUsername(db, person.username)) continue;
    await insertUser(db, {
      ...person,
      timezone: "Asia/Bangkok",
      passwordHash: await hashSecret(PASSWORD),
      recoveryCodeHash: await hashSecret(newRecoveryCode()),
    });
  }
  const [first, second] = await Promise.all(demo.map((d) => findUserByUsername(db, d.username)));
  const sample = await seedSample(db, first!, second!, new Date());
  const notes = {
    added: " with sample calendar data",
    kept: "",
    partial: ". Sample data is incomplete: empty the database and seed again",
  };
  process.stdout.write(
    `Seeded: ${demo.map((d) => d.username).join(", ")} / ${PASSWORD}${notes[sample]}\n`,
  );
  process.exit(0);
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${String(error)}\n`);
  process.exit(1);
});
