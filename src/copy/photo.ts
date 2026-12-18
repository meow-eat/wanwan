import { config } from "@/config";
import { formatBytes } from "@/domain/format-bytes";

export const photo = {
  choose: "Choose photo",
  take: "Take photo",
  remove: "Remove photo",
  hint: "Any size is fine. Big photos are shrunk for you and cropped to a circle.",
  cropTitle: "Crop your photo",
  zoom: "Zoom",
  use: "Use photo",
  shrinking: "Shrinking",
  uploading: "Uploading",
  sizes: (before: string, after: string) => `${before} → ${after}`,
  notAPhoto: "That is not a photo. Use JPG, PNG or WebP.",
  notAPhotoNamed: (name: string) => `${name} is not a photo. Use JPG, PNG or WebP.`,
  tooLarge: `That photo is too big. Photos can be up to ${formatBytes(config.photo.maxUploadBytes)}.`,
  heic: "That photo format is not supported. Use JPG, PNG or WebP.",
  unreadable: "This photo could not be opened. Try another one.",
  removeTitle: "Remove your photo?",
  removeBody: "Your initial will show again.",
};
