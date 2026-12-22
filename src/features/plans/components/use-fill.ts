"use client";

import { useState } from "react";

import type { PlanDayEntry } from "@/domain/plan-apply";

import type { PlanDetailView } from "../server/view";
import { useSaveDays } from "./use-plan-days";

/**
 * Paste and Split write over the days they fill. Days they do not fill keep their text, and days
 * that already have other text are replaced only after the person agrees.
 */
export function useFill(plan: PlanDetailView, entries: PlanDayEntry[]) {
  const { save, busy, message } = useSaveDays(plan);
  const [asking, setAsking] = useState(false);
  const written = new Map(plan.days.map((day) => [day.date, day.title]));
  const replaced = entries.filter(
    (entry) => written.has(entry.date) && written.get(entry.date) !== entry.title,
  ).length;

  function write() {
    // The error shows on the page, which the sheet would cover.
    setAsking(false);
    const filled = new Set(entries.map((entry) => entry.date));
    void save([...plan.days.filter((day) => !filled.has(day.date)), ...entries]);
  }

  return {
    busy,
    message,
    replaced,
    asking,
    cancel: () => setAsking(false),
    fill: () => (replaced > 0 ? setAsking(true) : write()),
    write,
  };
}
