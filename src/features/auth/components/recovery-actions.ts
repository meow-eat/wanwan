import { config } from "@/config";
import { copy } from "@/copy";
import { color } from "@/lib/tokens";

/** The clipboard API only exists on https, so plain-HTTP LAN testing needs the fallback. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

export function saveCodeImage(words: string[]) {
  const { width, marginX, titleY, firstRowY, rowHeight, bottomSpace, titleSize, wordSize } =
    config.recoveryImage;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = bottomSpace + words.length * rowHeight;
  const context = canvas.getContext("2d");
  if (!context) return;

  context.fillStyle = color("bg");
  context.fillRect(0, 0, width, canvas.height);
  context.fillStyle = color("text");
  context.font = `bold ${titleSize}px sans-serif`;
  context.fillText(copy.recovery.imageTitle, marginX, titleY);
  context.font = `${wordSize}px sans-serif`;
  words.forEach((word, i) =>
    context.fillText(`${i + 1}. ${word}`, marginX, firstRowY + i * rowHeight),
  );

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = copy.recovery.imageFile;
  link.click();
}
