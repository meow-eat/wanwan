import { Lock } from "lucide-react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

/** Under the tab content of a deleted group, so the missing buttons make sense. */
export function ArchivedFootnote() {
  return (
    <p className="text-text-muted text-small px-page flex items-center justify-center gap-1.5 py-3 font-bold">
      <Lock size={iconSize.xs} aria-hidden />
      {copy.groups.archivedReadOnly}
    </p>
  );
}
