import { SectionTitle } from "@/components/ui/Card";
import { copy } from "@/copy";
import type { SpecialDayKind } from "@/domain/enums";
import { SpecialDayRow } from "@/features/special-days/components/SpecialDayList";

type Props = { days: { id: string; kind: SpecialDayKind; name: string }[] };

/** Special days that fall today. Information only, so they sit above the schedule. */
export function SpecialDaysSection({ days }: Props) {
  if (days.length === 0) return null;
  return (
    <section className="px-page">
      <SectionTitle tight>{copy.today.specialDaysTitle}</SectionTitle>
      <ul className="flex flex-col gap-2.5">
        {days.map((day) => (
          <li key={day.id}>
            <SpecialDayRow day={day} subtitle={copy.specialDays.kinds[day.kind]} />
          </li>
        ))}
      </ul>
    </section>
  );
}
