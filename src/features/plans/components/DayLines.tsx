import { SectionTitle } from "@/components/ui/Card";
import { CardList } from "@/components/ui/CardList";
import type { PlainDate } from "@/domain/plain-date";

import { dayText } from "../format";
import type { DayLine } from "./detail-days";

type Props = { title: string; lines: DayLine[]; today: PlainDate; footer?: string };

/** A titled list of days, each with what it says. */
export function DayLines({ title, lines, today, footer }: Props) {
  if (lines.length === 0) return null;
  return (
    <section>
      <SectionTitle tight>{title}</SectionTitle>
      <CardList>
        {lines.map((line) => (
          <li key={line.date} className="text-body flex justify-between gap-3 px-3.5 py-2.5">
            <span className="font-extrabold whitespace-nowrap">{dayText(line.date, today)}</span>
            <span className="min-w-0 text-right font-bold break-words">{line.text}</span>
          </li>
        ))}
        {footer && <li className="text-text-muted text-meta px-3.5 py-2.5 font-bold">{footer}</li>}
      </CardList>
    </section>
  );
}
