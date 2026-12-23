import type { RsvpStatus } from "./enums";

export type RsvpGroup = RsvpStatus | "no_reply";

/** Sorts the members of a group by their answer, keeping their order within each answer. */
export function groupByAnswer<T extends { answer: RsvpStatus | null }>(members: T[]) {
  const groups: Record<RsvpGroup, T[]> = { going: [], maybe: [], not_going: [], no_reply: [] };
  for (const member of members) groups[member.answer ?? "no_reply"].push(member);
  return groups;
}
