import { cn } from "@/lib/cn";

const backgrounds = [
  "bg-avatar-1",
  "bg-avatar-2",
  "bg-avatar-3",
  "bg-avatar-4",
  "bg-avatar-5",
  "bg-avatar-6",
];

/** Initial on a colour that stays the same for the same person. */
export function Avatar({ name, seed }: { name: string; seed: string }) {
  const index = [...seed].reduce((sum, c) => sum + c.charCodeAt(0), 0) % backgrounds.length;
  return (
    <span
      aria-hidden
      className={cn(
        "border-surface text-card flex size-avatar flex-none items-center justify-center rounded-full border-2 font-extrabold uppercase",
        backgrounds[index],
      )}
    >
      {[...name][0]}
    </span>
  );
}
