import { Heart, Image as ImageIcon, Info, PartyPopper } from "lucide-react";

import { Card, SectionTitle } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { Mascot } from "@/components/ui/Mascot";
import { copy } from "@/copy";

/** Colours follow the category tokens the design reuses for these three rows. */
const items = {
  wishlist: { icon: Heart, tone: "bg-cat-activity-bg text-accent" },
  memories: { icon: ImageIcon, tone: "bg-cat-movie-bg text-cat-movie-fg" },
  specialDays: { icon: PartyPopper, tone: "bg-warning-soft text-warning-text" },
} as const;

/** What the person is asked to share, shown before any link exists. */
export function PersonIntro() {
  const t = copy.myPerson;
  return (
    <>
      <p className="text-text-muted text-body text-center">{t.addBody}</p>
      <div className="flex justify-center">
        <Mascot name="duo" size="pitch" />
      </div>
      <Card className="px-3.5 pb-1">
        <SectionTitle>{t.shareTitle}</SectionTitle>
        <ul>
          {t.shareItems.map(({ key, title, body }) => {
            const { icon: Icon, tone } = items[key];
            return (
              <li
                key={key}
                className="border-divider flex items-start gap-3 py-2.5 not-first:border-t"
              >
                <span
                  className={`rounded-chip flex size-9 flex-none items-center justify-center ${tone}`}
                >
                  <Icon size={iconSize.sm} aria-hidden />
                </span>
                <span className="flex-1">
                  <b className="text-body">{title}</b>
                  <span className="text-text-muted text-small block">{body}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="rounded-field bg-surface-tint text-accent-strong flex items-center gap-2.5 px-3.5 py-2.5">
        <Info size={iconSize.sm} aria-hidden className="flex-none" />
        <p className="text-small">
          {t.shareEdit} <b>{t.sharePrivate}</b>
        </p>
      </div>
      <p className="text-text-muted text-small text-center">{t.shareNote}</p>
    </>
  );
}
