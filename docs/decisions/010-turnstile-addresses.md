# 010: Cloudflare Turnstile addresses

Both addresses (the browser script and the server check) are constants in
`src/features/auth/turnstile-urls.ts`. They are not read from `env()` on purpose.

- They belong to an outside service, not to our host, so they do not break portability.
- Tests and local development already avoid the real service: the site and secret keys are
  Cloudflare's test keys, and the verifier is injected (`VerifyHuman`), so no test calls Cloudflare.
- An offline deployment would need its own check anyway, not only another address.

If a deployment ever has to point somewhere else, make the verify address an env variable first
(it only runs on the server). The script address is loaded in the browser, so it would need a
`NEXT_PUBLIC_` variable and a change to the content security policy.
