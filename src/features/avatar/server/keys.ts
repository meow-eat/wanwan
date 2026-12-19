/**
 * One place that knows how an avatar is named on disk. `users.avatar_path` holds the base; each
 * upload gets a new base so a browser never shows an old copy under a new picture.
 */
export const avatarBase = (userId: string, versionId: string) => `avatars/${userId}/${versionId}`;

export const fullKey = (base: string) => `${base}.webp`;
export const thumbKey = (base: string) => `${base}.thumb.webp`;
