"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { api, type ApiError } from "@/lib/api-client";
import { apiRoutes, routes } from "@/routes";

import {
  type EventFormValues,
  type Kept,
  switchMode,
  toPollUpdateBody,
  toRequestBody,
} from "../form-values";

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
  const [kept, setKept] = useState<Kept | null>(null);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function patch(change: Partial<EventFormValues>) {
    setValues((current) => ({ ...current, ...change }));
  }

  /** A category belongs to where the event goes, so moving it clears the pick. */
  function setGroup(groupId: string | null) {
    setValues((current) => ({ ...current, groupId, categoryId: null }));
  }

  function setFinding(finding: boolean, friendsIds: string[]) {
    setError(null);
    const next = switchMode(values, finding, friendsIds, kept);
    setValues(next.values);
    setKept(next.kept);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const body = existing && values.finding ? toPollUpdateBody(values) : toRequestBody(values, tz);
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

  return { values, set, patch, setGroup, setFinding, onSubmit, error, busy };
}
