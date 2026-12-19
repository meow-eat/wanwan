const KB = 1024;
const MB = KB * 1024;

/** "18 MB", "1.4 MB", "320 KB": one decimal only when it helps. */
export function formatBytes(bytes: number): string {
  if (bytes >= MB) {
    const value = bytes / MB;
    return `${value >= 10 ? Math.round(value) : Math.round(value * 10) / 10} MB`;
  }
  return `${Math.max(1, Math.round(bytes / KB))} KB`;
}
