import { apiRoutes } from "@/routes";

import { avatarVersion } from "./server/keys";

/** Image URL for a person, or undefined when they have no photo and the initial shows. */
export function avatarSrc(userId: string, avatarPath: string | null): string | undefined {
  if (!avatarPath) return undefined;
  return `${apiRoutes.userAvatar(userId)}?v=${avatarVersion(avatarPath)}`;
}
