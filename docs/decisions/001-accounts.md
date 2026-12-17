# 001: Accounts and sessions

- The cookie is `token.hmac`; only sha256(token) is stored. `proxy.ts` re-sends it on each page so
  it rolls with the 30-day session.
- `Secure` follows `APP_URL`: https gets it, plain-HTTP LAN testing does not.
- Login counts attempts before checking the password, so parallel guesses cannot pass the limit.
  A success clears the username counter and refunds the IP counter.
- Changing the password or making a new recovery code asks for the current password.
- The client IP is read only from `CLIENT_IP_HEADER`, which is empty by default: a client can
  forge any header. Empty means everyone shares one per-IP allowance, so set it at Go live
  (`cf-connecting-ip` behind cloudflared).
- Only a real failure starts a pause; successful attempts never move a rate-limit window.
- Recovery words come from the BIP39 English list (2048 words, 8 words = 88 bits).
