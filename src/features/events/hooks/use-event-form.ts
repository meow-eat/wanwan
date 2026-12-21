"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { api, type ApiError } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

import { type EventFormValues, toRequestBody } from "../form-values";

type Options = {
  initial: EventFormValues;
  /** Set when editing: the id, and the `updatedAt` that was read, so a stale save is refused. */
  existing?: { id: string; updatedAt: string };
  /** The zone the times are typed in: the device's for a new event, the event's own when editing. */
  tz: string;
};

export function useEventForm({ initial, existing, tz }: Options) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  /** A category belongs to where the event goes, so moving it clears the pick. */
  function setGroup(groupId: string | null) {
    setValues((current) => ({ ...current, groupId, categoryId: null }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const body = toRequestBody(values, tz);
    const result = existing
      ? await api<{ event: { id: string } }>(apiRoutes.event(existing.id), "PATCH", {
          ...body,
          updatedAt: existing.updatedAt,
        })
      : await api<{ event: { id: string } }>(apiRoutes.events, "POST", body);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    router.push(routes.event(result.data.event.id));
    router.refresh();
  }

  return { values, set, setGroup, onSubmit, error, busy };
}
