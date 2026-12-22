import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import type { PlanDayEntry } from "@/domain/plan-apply";

import { DayLines } from "./DayLines";

/** The first days a paste or a split would write. */
const SHOWN = 3;

type Props = { entries: PlanDayEntry[]; today: PlainDate; total: (hidden: number) => string };

export function FillPreview({ entries, today, total }: Props) {
  const hidden = entries.length - SHOWN;
  return (
    <DayLines
      title={copy.plans.previewHeading}
      lines={entries.slice(0, SHOWN).map(({ date, title }) => ({ date, text: title }))}
      today={today}
      footer={hidden > 0 ? total(hidden) : undefined}
    />
  );
}
