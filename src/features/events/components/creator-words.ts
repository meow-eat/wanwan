import { copy } from "@/copy";

/** "by You" or "by Nook" on a row of a group's page; nothing if the creator is gone. */
export const creatorWords = (event: { byMe: boolean; creatorName: string | null }) =>
  event.byMe ? copy.groups.eventByYou : event.creatorName && copy.groups.eventBy(event.creatorName);
