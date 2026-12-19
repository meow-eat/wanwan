import { Client } from "pg";

export const APP_ROLE = "wanwan_app";

/**
 * Lets the app role log in with the password from the app's own connection string, so the two cannot
 * drift apart. Refuses any other user: the owner role would silently bypass row level security.
 */
export async function enableAppLogin(ownerUrl: string, appUrl: string): Promise<void> {
  const { username, password } = new URL(appUrl);
  if (username !== APP_ROLE || !password) {
    throw new Error(`DATABASE_URL must use the ${APP_ROLE} role with a password`);
  }
  const client = new Client({ connectionString: ownerUrl });
  await client.connect();
  try {
    const literal = client.escapeLiteral(decodeURIComponent(password));
    await client.query(`alter role ${APP_ROLE} login password ${literal}`);
  } finally {
    await client.end();
  }
}
