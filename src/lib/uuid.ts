import { z } from "zod";

/** For ids that arrive in a URL: anything else is "not found" rather than a database error. */
export const isUuid = (value: string) => z.uuid().safeParse(value).success;
