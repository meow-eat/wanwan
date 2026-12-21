import { z } from "zod";

import { config } from "@/config";

/** The `?date=` of a calendar page, inside the range events may have. */
export const calendarDateSchema = z.iso
  .date()
  .refine((date) => date >= config.event.firstDate && date <= config.event.lastDate);
