import "server-only";

import { getDb } from "@/db/client";
import { systemClock } from "@/domain/clock";

import { getThread } from "./service";

export const loadThread = (userId: string, eventId: string) =>
  getThread(getDb(), userId, eventId, systemClock.now());
