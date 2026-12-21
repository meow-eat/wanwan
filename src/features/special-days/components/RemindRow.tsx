import { Bell } from "lucide-react";

import { ComingSoonRow } from "@/components/ui/ComingSoonRow";
import { copy } from "@/copy";

/** Reminders arrive with notifications (M5); the row is drawn so the form matches the design. */
export function RemindRow() {
  return (
    <ComingSoonRow
      icon={Bell}
      title={copy.specialDays.remindMe}
      hint={copy.specialDays.remindHint}
    />
  );
}
