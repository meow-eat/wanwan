const base = "https://challenges.cloudflare.com/turnstile/v0";

/** Cloudflare's own address, not ours; both ends of the check read it from here. */
export const turnstileScriptUrl = `${base}/api.js?render=explicit`;
export const turnstileVerifyUrl = `${base}/siteverify`;
