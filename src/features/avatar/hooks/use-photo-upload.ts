"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { config } from "@/config";
import { copy } from "@/copy";
import { formatBytes } from "@/domain/format-bytes";
import { api, type ApiError, errorMessage, upload } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

import { type CropArea, cropPhoto, shrinkPhoto } from "../image-tools";

/** The same list as the file input's `accept`; HEIC is left out so Safari converts it itself. */
export const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
const heicTypes = ["image/heic", "image/heif"];
const heicName = /\.hei[cf]$/i;

export type UploadStep = "idle" | "shrinking" | "cropping" | "uploading" | "removing";

const stepLabel: Partial<Record<UploadStep, string>> = {
  shrinking: copy.photo.shrinking,
  uploading: copy.photo.uploading,
};

export function refusal(file: File): string | undefined {
  // Android and desktop pickers can still hand over HEIC, so it gets its own advice.
  // Some pickers give HEIC files no type at all, so the name counts too.
  if (heicTypes.includes(file.type.toLowerCase()) || heicName.test(file.name)) {
    return copy.photo.heic;
  }
  // Some phones give no type at all; the server checks the bytes either way.
  if (file.type && !acceptedTypes.includes(file.type)) return copy.photo.notAPhotoNamed(file.name);
  if (file.size > config.photo.maxUploadBytes) return copy.photo.tooLarge;
  return undefined;
}

export function usePhotoUpload() {
  const router = useRouter();
  const [step, setStep] = useState<UploadStep>("idle");
  const [error, setError] = useState<string | null>(null);
  const [sizes, setSizes] = useState<string | null>(null);
  const [shrunk, setShrunk] = useState<{ blob: Blob; url: string } | null>(null);

  useEffect(() => () => (shrunk ? URL.revokeObjectURL(shrunk.url) : undefined), [shrunk]);

  const fail = (apiError: ApiError) => {
    setError(errorMessage(apiError) ?? copy.errors.generic);
    setStep("idle");
  };
  const done = () => {
    setStep("idle");
    setShrunk(null);
    router.refresh();
  };

  async function choose(file: File) {
    setError(null);
    const refused = refusal(file);
    if (refused) return setError(refused);
    setStep("shrinking");
    try {
      const blob = await shrinkPhoto(file);
      setSizes(copy.photo.sizes(formatBytes(file.size), formatBytes(blob.size)));
      setShrunk({ blob, url: URL.createObjectURL(blob) });
      setStep("cropping");
    } catch {
      setError(copy.photo.unreadable);
      setStep("idle");
    }
  }

  async function confirmCrop(area: CropArea) {
    if (!shrunk) return;
    setStep("uploading");
    try {
      const form = new FormData();
      form.set("file", await cropPhoto(shrunk.blob, area), "avatar.jpg");
      const result = await upload(apiRoutes.myAvatar, form);
      if (result.ok) done();
      else fail(result.error);
    } catch {
      setError(copy.photo.unreadable);
      setStep("idle");
    }
  }

  async function remove() {
    setError(null);
    setStep("removing");
    const result = await api(apiRoutes.myAvatar, "DELETE");
    if (result.ok) done();
    else fail(result.error);
  }

  return {
    step,
    status: stepLabel[step],
    sizes,
    error,
    photoUrl: step === "cropping" || step === "uploading" ? (shrunk?.url ?? null) : null,
    choose,
    confirmCrop,
    cancelCrop: () => {
      setShrunk(null);
      setStep("idle");
    },
    remove,
  };
}
