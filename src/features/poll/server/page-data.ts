import "server-only";

import { notFound } from "next/navigation";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";
import type { Viewer } from "@/features/events/server/service";
import { AppError } from "@/lib/errors";

import { getPollBoard } from "./vote-service";

/** The event can be deleted or left between the page's two reads: that is a 404, not an error. */
export async function loadPollBoard(viewer: Viewer, eventId: string) {
  try {
    return await getPollBoard(getDb(), viewer, eventId, systemClock.now());
  } catch (error) {
    if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
    throw error;
  }
}
