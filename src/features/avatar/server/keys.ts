/**
 * One place that knows how an avatar is named on disk. `users.avatar_path` holds the base; each
 * upload gets a new base so a browser never shows an old copy under a new picture.
 */
export const avatarBase = (userId: string, versionId: string) => `avatars/${userId}/${versionId}`;

export const fullKey = (base: string) => `${base}.webp`;
export const thumbKey = (base: string) => `${base}.thumb.webp`;

/** The version in a base, used in the image URL so a new photo gets a new URL. */
export const avatarVersion = (base: string) => base.slice(base.lastIndexOf("/") + 1);

/**
 * What a response may carry about a photo. The base shows where the file is stored, which no
 * client needs to know (and which would be hard to change when storage moves), so only the version
 * leaves the server.
 */
export const avatarVersionOf = (base: string | null) =>
  base === null ? null : avatarVersion(base);
