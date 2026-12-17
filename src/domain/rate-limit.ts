export function attemptsLeft(count: number, limit: number): number {
  return Math.max(0, limit - count);
}

export function retryAfterMinutes(windowStart: Date, windowSeconds: number, now: Date): number {
  const ms = windowStart.getTime() + windowSeconds * 1000 - now.getTime();
  return Math.max(1, Math.ceil(ms / 60_000));
}
