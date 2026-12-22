import { Link2, MapPin } from "lucide-react";
import type { InputHTMLAttributes } from "react";

import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";
import { type ApiError, fieldMessage } from "@/lib/api-client";

import type { EventFormValues } from "../form-values";

type Props = {
  values: EventFormValues;
  set: <K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) => void;
  error: ApiError | null;
};

function Row({
  icon: Icon,
  label,
  ...input
}: { icon: typeof MapPin; label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="border-divider flex min-h-12 items-center gap-3 py-1 pr-5 pl-3.5 not-first:border-t">
      <span className="bg-surface-soft flex size-8 flex-none items-center justify-center rounded-[10px]">
        <Icon size={iconSize.row} aria-hidden className="text-accent" />
      </span>
      <span className="sr-only">{label}</span>
      <input
        {...input}
        className="text-field placeholder:text-text-faint min-h-touch min-w-0 flex-1 bg-transparent font-bold"
      />
    </label>
  );
}

/** Place and Link in one card, one row each, as the design groups them. */
export function PlaceLinkCard({ values, set, error }: Props) {
  const t = copy.events;
  const message = fieldMessage(error, "place") ?? fieldMessage(error, "link");
  return (
    <fieldset>
      <legend className="text-text-muted text-meta mb-1.5 font-extrabold tracking-wide uppercase">
        {t.placeAndLink}
      </legend>
      <div className="rounded-card border-border bg-surface overflow-hidden border">
        <Row
          icon={MapPin}
          label={t.place}
          value={values.place}
          onChange={(event) => set("place", event.target.value)}
          placeholder={t.placePlaceholder}
          aria-invalid={Boolean(fieldMessage(error, "place"))}
        />
        <Row
          icon={Link2}
          label={t.link}
          type="url"
          inputMode="url"
          value={values.link}
          onChange={(event) => set("link", event.target.value)}
          placeholder={t.linkPlaceholder}
          aria-invalid={Boolean(fieldMessage(error, "link"))}
        />
      </div>
      {message && (
        <p role="alert" className="text-danger text-small mt-1.5 font-bold">
          {message}
        </p>
      )}
    </fieldset>
  );
}
