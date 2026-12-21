"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { SpecialDayKind } from "@/domain/enums";
import { useApiForm } from "@/lib/use-api-form";
import { apiRoutes, routes } from "@/routes";

import type { FormSpecialDay } from "./SpecialDayForm";

/** The fields of the form and the save. A birthday is always yearly, as the design says. */
export function useSpecialDayForm(existing: FormSpecialDay | undefined, today: string) {
  const router = useRouter();
  const start = existing ?? { kind: "birthday", name: "", date: today, repeat: "yearly" };
  const [kind, setKind] = useState<SpecialDayKind>(start.kind);
  const [name, setName] = useState(start.name);
  const [date, setDate] = useState(start.date);
  const [chosenRepeat, setChosenRepeat] = useState(start.repeat);
  const repeat = kind === "birthday" ? "yearly" : chosenRepeat;
  const form = useApiForm({
    path: existing ? apiRoutes.specialDay(existing.id) : apiRoutes.specialDays,
    method: existing ? "PATCH" : "POST",
    // The kind is only sent for a new day: it cannot change afterwards (decisions/015).
    extra: () => ({
      name,
      date,
      repeat,
      kind: existing ? undefined : kind,
      updatedAt: existing?.updatedAt,
    }),
    onSuccess: () => {
      router.push(routes.specialDays);
      router.refresh();
    },
  });
  return {
    ...form,
    kind,
    setKind,
    name,
    setName,
    date,
    setDate,
    repeat,
    setRepeat: setChosenRepeat,
  };
}
