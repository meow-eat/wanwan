# 004: Where the app differs from the screens

- No Google buttons or email fields (v1 rules); Sign up and Sign-in & recovery text reworded to match.
- Forgot has no Email tab; it gained a New password field and then shows the replacement code.
- Turnstile is also on Login and Forgot (spec), hidden unless Cloudflare needs interaction.
- Offline shows one "Try again" button: nothing is cached yet, so no "Keep reading" or sync time.
- Settings rows for later features are shown, disabled, with "Coming soon".
- Inputs are 44px tall (owner found the first 50px too tall), radius 14px (spec), text 16px so iOS
  does not zoom.
- The colour check script now allows `color("name")`, which its pattern used to reject.
- `design/tokens.json` is the live token file; `design/tokens/` is the original hand-off kit.
- Sign up shows the M01 mascot beside the title, laid out like the error state (owner's request).
