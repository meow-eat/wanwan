# 001: Accounts and sessions

- The cookie is `token.hmac`; only sha256(token) is stored. `proxy.ts` re-sends it on each page so
  it rolls with the 30-day session.
- `Secure` follows `APP_URL`: https gets it, plain-HTTP LAN testing does not.
- Login counts attempts before checking the password, so parallel guesses cannot pass the limit.
  A success clears the username counter and refunds the IP counter.
- Changing the password or making a new recovery code asks for the current password.
- The client IP comes from `CLIENT_IP_HEADER`. Without a proxy a client can forge it; behind
  cloudflared set it to `cf-connecting-ip`.
- Recovery words come from the BIP39 English list (2048 words, 8 words = 88 bits).
