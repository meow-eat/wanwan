import { apiRoutes } from "@/routes";

/** Image URL for a person, or undefined when they have no photo and the initial shows. */
export function avatarSrc(userId: string, avatarVersion: string | null): string | undefined {
  if (!avatarVersion) return undefined;
  return `${apiRoutes.userAvatar(userId)}?v=${avatarVersion}`;
}
