import type { PlainDate } from "./plain-date";
import { plainDateIn, zonedParts } from "./zoned-time";

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
/** The hours the design draws; the grid grows when an event falls outside them. */
const FIRST_HOUR = 9;
const LAST_HOUR = 21;
/** A very short event still needs room for its title, and counts as this long when they collide. */
const MIN_BLOCK_MINUTES = 30;

export interface GridBlock<T> {
  item: T;
  /** Minutes from midnight of the day shown. */
  start: number;
  end: number;
  /** Events that overlap stand side by side: this one is `column` of `columns`. */
  column: number;
  columns: number;
}

type Timed = { startsAt: Date; endsAt: Date };

/** Minutes into `day` in the viewer's zone, cut to the day when the event began or ends elsewhere. */
function minuteOf(instant: Date, day: PlainDate, timeZone: string): number {
  const on = plainDateIn(instant, timeZone);
  if (on < day) return 0;
  if (on > day) return HOURS_PER_DAY * MINUTES_PER_HOUR;
  const { hour, minute } = zonedParts(instant, timeZone);
  return hour * MINUTES_PER_HOUR + minute;
}

/** Columns are shared by a cluster: events linked to each other by overlaps. */
function placeCluster<T>(cluster: GridBlock<T>[]) {
  const columnEnds: number[] = [];
  for (const block of cluster) {
    const free = columnEnds.findIndex((end) => end <= block.start);
    block.column = free === -1 ? columnEnds.length : free;
    columnEnds[block.column] = block.end;
  }
  for (const block of cluster) block.columns = columnEnds.length;
}

function placeColumns<T>(blocks: GridBlock<T>[]) {
  let cluster: GridBlock<T>[] = [];
  let clusterEnd = 0;
  for (const block of blocks) {
    if (block.start >= clusterEnd) {
      placeCluster(cluster);
      cluster = [];
    }
    cluster.push(block);
    clusterEnd = Math.max(clusterEnd, block.end);
  }
  placeCluster(cluster);
}

/** The hour grid of the Day view for the timed events of one day. */
export function dayGrid<T extends Timed>(events: readonly T[], day: PlainDate, timeZone: string) {
  const blocks: GridBlock<T>[] = events
    .map((item) => {
      const start = minuteOf(item.startsAt, day, timeZone);
      const end = Math.max(minuteOf(item.endsAt, day, timeZone), start + MIN_BLOCK_MINUTES);
      return { item, start, end, column: 0, columns: 1 };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  placeColumns(blocks);
  const fromHour = Math.min(
    FIRST_HOUR,
    ...blocks.map((b) => Math.floor(b.start / MINUTES_PER_HOUR)),
  );
  const toHour = Math.max(LAST_HOUR, ...blocks.map((b) => Math.ceil(b.end / MINUTES_PER_HOUR)));
  return { fromHour, toHour: Math.min(toHour, HOURS_PER_DAY), blocks };
}
