# 011: Uploaded photos

First upload in the app (profile photo, #8). Receipts (M7) and event photos (M8) reuse it.

- **One storage layer.** `src/lib/storage.ts` has `put / get / delete` and writes under `UPLOAD_DIR`.
  Keys are made by the app from ids it generated; the disk implementation also refuses any key that
  is not lowercase letters, digits, `-` and `/`, and any path outside the folder.
- **Content, not names.** `src/domain/image-type.ts` reads the first bytes. HEIC gets its own error,
  because Safari converts it before upload and a raw one means something went wrong.
- **sharp** makes a WebP (long side at most 2048 px) and a 480 px thumbnail from the upright image. It
  writes no EXIF or GPS data, so none is stored. sharp is a native module: the `node:26-slim` image
  is glibc, so its prebuilt binaries work and `output: "standalone"` copies them.
- **New file per upload.** `users.avatar_path` holds `avatars/<user id>/<version id>`; the full file
  and the thumbnail are that base plus `.webp` and `.thumb.webp`. The image URL carries the version,
  so a new photo is never hidden by a cached old one. The old files are deleted after the row changes.
- **No public URLs.** `GET /api/users/:id/avatar` answers for yourself and for current members of a
  group you are in. Everyone else gets 404, the same as for a person with no photo.
- **Cache.** A photo is kept in the browser but checked on every use (`private, no-cache` and an
  `ETag` made from the version), so a person who leaves a group stops seeing the photo at once.
  An unchanged photo costs a permission check and a 304, not a file read.
- **Big or hostile uploads.** The body is counted while it is read and dropped at the limit, because
  `Content-Length` can be missing. sharp refuses inputs over a pixel limit before it unpacks them, and
  opens the upload once: the thumbnail is made from the stored copy, not from the upload again.
- **A failed write** (full disk) removes the files already written, so nothing is left without a row.
- **Upload limit** is 60 per user per hour, counted in `rate_limits` before the file is read.
