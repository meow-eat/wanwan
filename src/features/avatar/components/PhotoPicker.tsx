"use client";

import { Image as ImageIcon, Trash2 } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { iconSize } from "@/components/ui/icon-size";
import { copy } from "@/copy";

import { acceptedTypes, usePhotoUpload } from "../hooks/use-photo-upload";
import { CropSheet } from "./CropSheet";
import { PhotoProgress } from "./PhotoProgress";

type Props = { userId: string; nickname: string; src?: string };

export function PhotoPicker({ userId, nickname, src }: Props) {
  const upload = usePhotoUpload();
  const chooseInput = useRef<HTMLInputElement>(null);
  const takeInput = useRef<HTMLInputElement>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const busy = upload.step !== "idle";

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clearing lets the same file be picked again after an error.
    event.target.value = "";
    if (file) void upload.choose(file);
  }

  return (
    <section className="flex flex-col items-center gap-3">
      <div className="relative">
        <Avatar name={nickname} seed={userId} src={src} size="lg" />
        <span
          aria-hidden
          className="bg-primary text-on-primary border-bg absolute right-0 bottom-0 flex size-badge items-center justify-center rounded-full border-3"
        >
          <ImageIcon size={iconSize.sm} />
        </span>
      </div>

      {upload.status && <PhotoProgress label={upload.status} sizes={upload.sizes} />}
      {upload.error && <Alert>{upload.error}</Alert>}

      <input
        ref={chooseInput}
        type="file"
        accept={acceptedTypes.join(",")}
        hidden
        onChange={onPick}
        aria-label={copy.photo.choose}
      />
      <input
        ref={takeInput}
        type="file"
        accept={acceptedTypes.join(",")}
        capture="user"
        hidden
        onChange={onPick}
        aria-label={copy.photo.take}
      />
      <div className="flex gap-2">
        <Button
          variant="secondary"
          compact
          disabled={busy}
          onClick={() => chooseInput.current?.click()}
        >
          {copy.photo.choose}
        </Button>
        <Button
          variant="secondary"
          compact
          disabled={busy}
          onClick={() => takeInput.current?.click()}
        >
          {copy.photo.take}
        </Button>
      </div>
      {src && (
        <Button variant="danger" compact disabled={busy} onClick={() => setConfirmingRemove(true)}>
          <Trash2 size={iconSize.sm} aria-hidden />
          {copy.photo.remove}
        </Button>
      )}
      <p className="text-text-muted text-small text-center">{copy.photo.hint}</p>

      <CropSheet
        photoUrl={upload.photoUrl}
        busy={upload.step === "uploading"}
        onCancel={upload.cancelCrop}
        onConfirm={(area) => void upload.confirmCrop(area)}
      />
      <ConfirmSheet
        open={confirmingRemove}
        onClose={() => setConfirmingRemove(false)}
        onConfirm={() => {
          setConfirmingRemove(false);
          void upload.remove();
        }}
        title={copy.photo.removeTitle}
        body={copy.photo.removeBody}
        confirmLabel={copy.photo.remove}
        variant="danger"
        busy={upload.step === "removing"}
      />
    </section>
  );
}
