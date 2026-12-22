import { config } from "@/config";

const reach = `the next ${config.event.maxWindowDays} days`;

/** The group's colour names and the Events tab of its page. */
export const groupEvents = {
  colors: {
    "group-duo": "Pink",
    "group-purple": "Purple",
    "group-blue": "Blue",
    "group-green": "Green",
    "group-yellow": "Yellow",
  },
  noEvents: `No events in ${reach}`,
  eventsReach: `Showing ${reach}. Later events are on your calendar.`,
  /** A deleted group's events are off the calendar, so it must not send people there. */
  eventsReachArchived: `Showing ${reach}.`,
  noEventsBody: "Plan something together. Events further ahead are on your calendar.",
  noEventsArchived: "Older and later events are not listed here.",
  addEvent: "Add an event",
  eventBy: (name: string) => `by ${name}`,
  eventByYou: "by You",
};
