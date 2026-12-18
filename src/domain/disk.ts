/** Share of the disk that is used. A filesystem with no blocks cannot hold anything: it counts as full. */
export function diskUsedPercent(blocks: number, available: number): number {
  if (blocks === 0) return 100;
  return Math.round((1 - available / blocks) * 100);
}
