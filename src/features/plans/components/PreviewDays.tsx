import { SectionTitle } from "@/components/ui/Card";
import { CardList } from "@/components/ui/CardList";
import { copy } from "@/copy";
import type { PlainDate } from "@/domain/plain-date";
import { cn } from "@/lib/cn";

import { dayText } from "../format";

export interface PreviewDay {
  date: PlainDate;
  items: { title: string; removed: boolean }[];
}

export function PreviewDays({ days, today }: { days: PreviewDay[]; today: PlainDate }) {
  if (days.length === 0) return null;
  return (
    <section>
      <SectionTitle tight>{copy.plans.firstDays}</SectionTitle>
      <CardList>
        {days.map((day) => (
          <li key={day.date} className="px-3.5 py-2.5">
            <p className="text-body font-extrabold">{dayText(day.date, today)}</p>
            <ul>
              {day.items.map((item, index) => (
                <li key={index} className="text-text-muted text-small flex items-center gap-2">
                  <span aria-hidden className="bg-primary size-1.5 flex-none rounded-full" />
                  <span className={cn("break-words", item.removed && "line-through")}>
                    {item.title}
                  </span>
                  {item.removed && (
                    <span className="text-danger text-meta font-extrabold">
                      {copy.plans.removed}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </CardList>
    </section>
  );
}
