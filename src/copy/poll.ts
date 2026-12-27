import { config } from "@/config";

export const pollFieldErrors = {
  pollTooFew: `Add at least ${config.poll.minOptions} dates.`,
  pollTooMany: `Use at most ${config.poll.maxOptions} dates.`,
  pollPast: "Remove the dates that are already over.",
  pollDuplicate: "The same date is there twice.",
} as const;

export const poll = {
  mode: "How to set the date",
  setTime: "Set a time",
  findDate: "Find a date",
  needsGroup: "Find a date needs a friends group.",
  dates: "Dates to vote on",
  count: (n: number) => `${n} of ${config.poll.maxOptions}`,
  addDate: "Add a date",
  add: "Add",
  cannotAdd: {
    endBeforeStart: "The end cannot be before the start.",
    pollPast: "This time is already over.",
    pollDuplicate: "This date is already on the list.",
  },
  remove: (date: string) => `Remove ${date}`,
  hint: `Pick ${config.poll.minOptions} to ${config.poll.maxOptions} dates. A date can last a few days, like a trip. Friends tick the ones that work. You pick the final date.`,
  start: "Start the vote",
  choosing: "Choosing a date",
  offered: "Offered dates",
  votingSoon: "Voting comes in a later update.",
  badge: "Poll",
  range: (first: string, last: string) => `${first} to ${last}`,
  dateCount: (n: number) => `${n} dates`,
} as const;
