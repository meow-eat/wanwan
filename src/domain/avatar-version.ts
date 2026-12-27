/** The version in a stored base (`avatars/<user>/<version>`), used in the image URL so a new photo gets a new URL. */
export const avatarVersion = (base: string) => base.slice(base.lastIndexOf("/") + 1);

/**
 * What a response may carry about a photo. The base shows where the file is stored, which no
 * client needs to know (and which would be hard to change when storage moves), so only the version
 * leaves the server.
 */
export const avatarVersionOf = (base: string | null) =>
  base === null ? null : avatarVersion(base);

/**
 * The photo of a group member as a viewer may load it: the photo route serves current members only,
 * and a deleted group has none, so there only your own is left.
 */
export const memberAvatarVersion = (base: string | null, archived: boolean, isSelf: boolean) =>
  !archived || isSelf ? avatarVersionOf(base) : null;
