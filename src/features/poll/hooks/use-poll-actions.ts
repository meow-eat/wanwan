import { useRouter } from "next/navigation";

import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { api, type ApiError, errorMessage, fieldMessage } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { useLeaveTo } from "@/lib/use-leave-to";
import { apiRoutes } from "@/routes";

const boardGone = new Set<ApiError["code"]>(["CONFLICT", "NOT_FOUND"]);
const outOfDate = new Set<ApiError["code"]>([...boardGone, "VALIDATION", "GROUP_ARCHIVED"]);

/** Saving the ticks and picking a date, with what to say when either is refused. */
export function usePollActions(eventId: string, groupHref: string) {
  const router = useRouter();
  const toast = useToast();
  const leave = useLeaveTo(groupHref);
  const save = useApiAction();
  const pick = useApiAction();

  // Re-read after a refusal that means the page is out of date.
  const reload = (error: ApiError) => {
    if (!outOfDate.has(error.code)) return;
    // The whole vote leaves the page with these, so only a toast is still there to say why.
    if (boardGone.has(error.code)) toast(errorMessage(error) ?? copy.errors.generic);
    router.refresh();
  };
  // A refused date has no field to sit beside here, so it is said with the other errors.
  const refused = fieldMessage(save.error, "optionIds") ?? fieldMessage(pick.error, "optionId");
  const clear = () => {
    save.clear();
    pick.clear();
  };

  return {
    clear,
    saving: save.busy,
    picking: pick.busy,
    pickError: pick.message,
    /** Closing the sheet drops what it said. */
    clearPick: pick.clear,
    /** For the page. A pick says its own error in the sheet. */
    problem: refused ?? save.message,
    save(optionIds: string[]) {
      clear();
      return save.run(
        () => api(apiRoutes.pollVotes(eventId), "PUT", { optionIds }),
        () => {
          toast(copy.poll.saved);
          leave();
        },
        reload,
      );
    },
    pick: (optionId: string) =>
      pick.run(
        () => api(apiRoutes.pollPick(eventId), "POST", { optionId }),
        // The same page, now with a time.
        () => router.refresh(),
        reload,
      ),
  };
}
