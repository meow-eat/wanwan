import "server-only";

import { notFound } from "next/navigation";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import { AppError } from "@/lib/errors";

import { getRsvps } from "./service";

/** The event can be deleted or left between the page's two reads: that is a 404, not an error. */
export async function loadRsvps(userId: string, eventId: string) {
  try {
    return await getRsvps(getDb(), userId, eventId, systemClock.now());
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}
