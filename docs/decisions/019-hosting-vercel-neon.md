# 019: Hosting on Vercel and Neon

The owner wants to use the app after Milestone 3, free of charge and without giving a payment card.
That rules out the home PC plan (needs a domain) and the free VM (needs a card).

- **Vercel Hobby + Neon free**, both in Singapore. `docker compose` stays for development and as the
  way to move to a server later.
- **Photos in the database** (`STORAGE_DRIVER=database`, table `stored_files`), because the host has
  no lasting disk. It goes through the same `Storage` interface as the disk, and one `pg_dump` then
  holds everything. Revisit at M8, when albums would fill the free storage.
- **No row level security on `stored_files`.** A file is reached only through a service that checks
  permission first, as with files on disk.
- **Migrations run in GitHub Actions**, not in the Vercel build: the owner password would otherwise be
  in the environment of the running app. The workflow and the Vercel build start from the same push
  and do not wait for each other, and Vercel deploys even when the migration fails. So both ways must
  work: a migration works with the code already running, and new code works with the schema before
  it. A change that cannot do both goes out in two releases, the migration first.
- **CSP with a nonce** set in `src/proxy.ts`; every page is rendered per request so its scripts get
  the nonce. The other security headers are in `next.config.ts`.
- **Not solved: reminders (M5).** There is no running worker, and free cron runs once a day. An outside
  scheduler calling often would keep Neon awake and likely pass the free compute quota. Decide before
  starting M5.
