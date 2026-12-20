import { copy } from "@/copy";

type Usage = { wishCount: number; eventCount: number };

/** The non-zero parts, so a category used by events only does not say "0 wishes". */
function parts({ wishCount, eventCount }: Usage) {
  return [
    wishCount > 0 && copy.categories.wishes(wishCount),
    eventCount > 0 && copy.categories.events(eventCount),
  ].filter((part): part is string => part !== false);
}

/** For a list row: "6 wishes · 4 events". */
export const usageLine = (usage: Usage) => parts(usage).join(" · ") || copy.categories.notUsed;

/** For a sentence: "3 wishes and 1 event". Empty when nothing uses the category. */
export const usageSentence = (usage: Usage) => parts(usage).join(" and ");
