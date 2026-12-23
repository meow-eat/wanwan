# Deploy: Vercel + Neon (free)

Why this setup: `docs/decisions/019-hosting-vercel-neon.md`.
Type secrets into the web pages only. Never put them in chat, an issue or a commit.

## 1. Values to prepare

From the Neon console, **Connect**, database `neondb`:

| Name      | What it is                                                                                |
| --------- | ----------------------------------------------------------------------------------------- |
| Owner URL | role `neondb_owner`, connection pooling **off**                                           |
| App URL   | same database with pooling **on** (host has `-pooler`), user `wanwan_app`, a new password |

Make the app password with `echo "Aa-$(openssl rand -hex 24)"` (mixed characters, as Neon asks of a
password, and still safe inside a URL) and the session secret with `openssl rand -hex 32`.
The role `wanwan_app` is made by the first migration, which also gives it that password. Row level
security applies to it, so the app must never connect as the owner.

## 2. Migrate (GitHub)

Repository > Settings > Secrets and variables > Actions > New repository secret:

- `MIGRATION_DATABASE_URL`: the owner URL
- `APP_DATABASE_URL`: the app URL

Then Actions > "Migrate the hosted database" > Run workflow, on `main`.
Never run `pnpm db:seed` against it: the demo account has a public password.

## 3. Vercel

Add New > Project > import the repository. Before the first deploy, add these for **Production** only:

| Name                                     | Value                                                     |
| ---------------------------------------- | --------------------------------------------------------- |
| `DATABASE_URL`                           | the app URL                                               |
| `APP_URL`                                | `https://<project>.vercel.app`, exactly as in the browser |
| `SESSION_SECRET`                         | the session secret                                        |
| `STORAGE_DRIVER`                         | `database`                                                |
| `CLIENT_IP_HEADER`                       | `x-vercel-forwarded-for`                                  |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET` | from step 4                                               |
| `ENABLE_EXPERIMENTAL_COREPACK`           | `1` (uses the pnpm version in `package.json`)             |

Do not add the owner URL here.

## 4. Turnstile (Cloudflare)

Turnstile > Add widget, hostname `<project>.vercel.app`, mode Managed. Copy both keys into Vercel,
then redeploy. If the address Vercel gave differs from `APP_URL`, fix `APP_URL` and redeploy.

## 5. Check

- `https://<project>.vercel.app/api/health` answers `"status":"ok"`.
- On a phone: sign up, keep the recovery code, upload a photo, add a to-do and an event, make an
  invite link.

## Backup

Needs Docker and gpg on your computer. Keep the passphrase somewhere other than the backups: without
it they cannot be opened.

```sh
read -rs BACKUP_DATABASE_URL && export BACKUP_DATABASE_URL   # the owner URL
read -rs BACKUP_PASSPHRASE && export BACKUP_PASSPHRASE
deploy/backup.sh                       # writes to ~/wanwan-backups
deploy/restore-check.sh <that file>    # once a month, and before inviting anyone
```

This is run by hand. Do it at least weekly and before every release with a migration, and copy the
file off this computer.

## Deploy files that live elsewhere

The tools look for these at a fixed place, so they are not in this folder.

| File | What it does |
| --- | --- |
| `vercel.json` | Vercel region |
| `.github/workflows/migrate.yml` | migrates the hosted database (step 2) |
| `Dockerfile`, `compose.yaml`, `.dockerignore` | development and self-hosting |
| `.env.example` | every setting the app reads |
| `docs/decisions/019-hosting-vercel-neon.md` | why this host |
