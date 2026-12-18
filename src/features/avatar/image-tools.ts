import { config } from "@/config";

export type CropArea = { x: number; y: number; width: number; height: number };

const { clientMaxSide, clientJpegQuality } = config.photo;

/** PNG and WebP can be see-through; JPEG cannot, so it needs something behind it. */
const behindTransparency = "white";

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the image"))),
      "image/jpeg",
      clientJpegQuality,
    );
  });
}

function drawn(source: CanvasImageSource, from: CropArea, to: { width: number; height: number }) {
  const canvas = document.createElement("canvas");
  canvas.width = to.width;
  canvas.height = to.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.fillStyle = behindTransparency;
  context.fillRect(0, 0, to.width, to.height);
  context.drawImage(source, from.x, from.y, from.width, from.height, 0, 0, to.width, to.height);
  return canvas;
}

/** Shrinks to about 2,000 px on the long side, turned upright, as JPEG. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, clientMaxSide / Math.max(bitmap.width, bitmap.height));
    const size = {
      width: Math.round(bitmap.width * scale),
      height: Math.round(bitmap.height * scale),
    };
    return await canvasToJpeg(
      drawn(bitmap, { x: 0, y: 0, width: bitmap.width, height: bitmap.height }, size),
    );
  } finally {
    bitmap.close();
  }
}

/** The square the person framed. The circle is only a view: the file stays square. */
export async function cropPhoto(photo: Blob, area: CropArea): Promise<Blob> {
  const bitmap = await createImageBitmap(photo);
  try {
    const side = Math.round(area.width);
    return await canvasToJpeg(drawn(bitmap, area, { width: side, height: side }));
  } finally {
    bitmap.close();
  }
}
