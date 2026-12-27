import { useRouter } from "next/navigation";

import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/copy";
import { api, type ApiError, fieldMessage } from "@/lib/api-client";
import { useApiAction } from "@/lib/use-api-action";
import { useLeaveTo } from "@/lib/use-leave-to";
import { apiRoutes } from "@/routes";

/** Saving the ticks and picking a date, with what to say when either is refused. */
export function usePollActions(eventId: string, groupHref: string) {
  const router = useRouter();
  const toast = useToast();
  const leave = useLeaveTo(groupHref);
  const save = useApiAction();
  const pick = useApiAction();

  // Re-read after a refusal, so a date that is over now shows as over.
  const reload = (error: ApiError) => {
    if (error.code === "VALIDATION") router.refresh();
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
    /** For the page. While the sheet is open it says its own error. */
    problem: (sheetOpen: boolean) =>
      refused ?? save.message ?? (sheetOpen ? undefined : pick.message),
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
