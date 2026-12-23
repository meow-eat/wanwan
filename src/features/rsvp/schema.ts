import { z } from "zod";

import { rsvpStatuses } from "@/domain/enums";

export const rsvpSchema = z.object({ status: z.enum(rsvpStatuses, { error: "invalid" }) });

export type RsvpInput = z.infer<typeof rsvpSchema>;
