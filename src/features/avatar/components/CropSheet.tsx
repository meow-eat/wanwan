"use client";

import dynamic from "next/dynamic";
import { type ComponentType, useState } from "react";
import type { CropperProps } from "react-easy-crop";

import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";

import type { CropArea } from "../image-tools";

// The crop library is only needed after someone picks a photo, so it stays out of the first load.
// `dynamic` drops the library's default props, so the ones it fills in are optional here.
type CropperType = ComponentType<
  Partial<CropperProps> & Pick<CropperProps, "crop" | "onCropChange">
>;
const Cropper = dynamic(() => import("react-easy-crop").then((m) => m.default as CropperType), {
  ssr: false,
});

const maxZoom = 3;
const zoomStep = 0.05;

type Props = {
  /** Object URL of the shrunk photo; the sheet is closed while there is none. */
  photoUrl: string | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (area: CropArea) => void;
};

export function CropSheet({ photoUrl, busy, onCancel, onConfirm }: Props) {
  return (
    <Sheet open={photoUrl !== null} onClose={onCancel} title={copy.photo.cropTitle}>
      {/* `key`: a new photo starts with a fresh crop, zoom and area, never the last photo's. */}
      {photoUrl && (
        <CropEditor
          key={photoUrl}
          photoUrl={photoUrl}
          busy={busy}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      )}
    </Sheet>
  );
}

function CropEditor({ photoUrl, busy, onCancel, onConfirm }: Props & { photoUrl: string }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<CropArea | null>(null);

  return (
    <>
      <div className="bg-text rounded-card relative aspect-square w-full overflow-hidden">
        <Cropper
          image={photoUrl}
          crop={crop}
          zoom={zoom}
          maxZoom={maxZoom}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={(_, pixels) => setArea(pixels)}
        />
      </div>
      <label className="text-body mt-3 mb-4 flex items-center gap-3 font-bold">
        {copy.photo.zoom}
        <input
          type="range"
          min={1}
          max={maxZoom}
          step={zoomStep}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="accent-accent min-h-touch flex-1"
        />
      </label>
      <div className="flex flex-col gap-2.5">
        <Button disabled={busy || !area} onClick={() => area && onConfirm(area)}>
          {copy.photo.use}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          {copy.common.cancel}
        </Button>
      </div>
    </>
  );
}
