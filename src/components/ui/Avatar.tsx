import Image from "next/image";

import { cn } from "@/lib/cn";

const backgrounds = [
  "bg-avatar-1",
  "bg-avatar-2",
  "bg-avatar-3",
  "bg-avatar-4",
  "bg-avatar-5",
  "bg-avatar-6",
];

const sizes = {
  sm: { box: "size-avatar-sm", letter: "text-meta" },
  md: { box: "size-avatar", letter: "text-card" },
  lg: { box: "size-avatar-lg", letter: "text-display" },
};

const ring = "border-surface flex-none rounded-full border-2";

type Props = { name: string; seed: string; src?: string; size?: keyof typeof sizes };

/** A photo when there is one, otherwise the initial on a colour that stays the same per person. */
export function Avatar({ name, seed, src, size = "md" }: Props) {
  const { box, letter } = sizes[size];
  if (src) {
    // `unoptimized`: the image comes from a route that checks permission, so the optimiser's own
    // fetch (which carries no cookie) could not read it.
    return (
      <span className={cn(ring, "relative block overflow-hidden", box)}>
        <Image src={src} alt="" fill unoptimized className="object-cover" />
      </span>
    );
  }
  const index = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0) % backgrounds.length;
  return (
    <span
      aria-hidden
      className={cn(
        ring,
        letter,
        "flex items-center justify-center font-extrabold uppercase",
        box,
        backgrounds[index],
      )}
    >
      {[...name][0]}
    </span>
  );
}
