import { ArrowRight, CircleDollarSign, ImagePlus } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/Card";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

const t = copy.events.later;

function Soon() {
  return (
    <span className="bg-surface-tint text-accent-strong text-meta rounded-full px-2 py-0.5 font-extrabold whitespace-nowrap">
      {copy.common.comingSoon}
    </span>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-card font-heading">{title}</h2>
        <Soon />
      </div>
      {children}
    </Card>
  );
}

/**
 * The cards of the design that come with later milestones: going, bill, photos and comments. They
 * are drawn so the page reads whole, but they hold no data and do nothing yet.
 */
export function EventLater() {
  return (
    <div aria-label={copy.common.comingSoon} className="flex flex-col gap-3">
      <Panel title={t.going}>
        <div className="grid grid-cols-3 gap-2">
          {t.goingOptions.map((option) => (
            <button
              key={option}
              type="button"
              disabled
              className="border-border-field bg-surface text-body min-h-touch rounded-field border-[1.5px] font-extrabold opacity-60"
            >
              {option}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title={t.bill}>
        <div className="flex items-center gap-3">
          <span className="bg-warning-soft flex size-10 flex-none items-center justify-center rounded-icon">
            <CircleDollarSign size={iconSize.md} aria-hidden className="text-warning-text" />
          </span>
          <p className="text-text-muted text-body">{t.billBody}</p>
        </div>
      </Panel>
      <Panel title={t.photos}>
        <button
          type="button"
          disabled
          aria-label={t.addPhoto}
          className="border-border-dashed text-accent flex size-16 items-center justify-center rounded-icon border-[1.5px] border-dashed opacity-60"
        >
          <ImagePlus size={iconSize.md} aria-hidden />
        </button>
      </Panel>
      <Panel title={t.comments}>
        <div className="flex items-center gap-2">
          <input
            disabled
            aria-label={t.commentPlaceholder}
            placeholder={t.commentPlaceholder}
            className="border-border-field bg-surface text-body min-h-touch min-w-0 flex-1 rounded-field border-[1.5px] px-3 opacity-60"
          />
          <button
            type="button"
            disabled
            aria-label={t.send}
            className="bg-primary text-on-primary size-touch flex flex-none items-center justify-center rounded-icon opacity-60"
          >
            <ArrowRight size={iconSize.md} aria-hidden />
          </button>
        </div>
      </Panel>
    </div>
  );
}
