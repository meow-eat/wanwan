import Image from "next/image";

const mascots = {
  wave: "M01-shiba-wave",
  calendar: "M02-fox-calendar",
  checklist: "M10-shiba-checklist",
  sleeping: "M05-seal-sleeping",
  party: "M06-seal-party",
  squeezed: "M09-bear-squeezed-door",
  search: "M08-fox-magnifier",
  reading: "M03-bear-reading",
  camera: "M11-puppy-camera",
  oops: "M14-cat-oops",
  wishlist: "M17-seal-wishlist",
  friends: "G01-friends-group",
  duo: "G02-duo-pair",
  onboardSolo: "O01-onboard-solo",
  onboardFriends: "O02-onboard-friends",
  onboardPerson: "O03-onboard-person",
} as const;

export type MascotName = keyof typeof mascots;

/** Every size a mascot is drawn at, in px. */
const sizes = {
  hero: { width: 230, height: 170 },
  pitch: { width: 170, height: 140 },
  empty: { width: 220, height: 150 },
  alert: { width: 190, height: 140 },
  welcome: { width: 150, height: 110 },
  intro: { width: 110, height: 82 },
  heading: { width: 92, height: 70 },
  card: { width: 60, height: 56 },
} as const;

/** Decorative only, hence the empty alt. */
export function Mascot({ name, size }: { name: MascotName; size: keyof typeof sizes }) {
  const { width, height } = sizes[size];
  return (
    <Image
      src={`/mascots/${mascots[name]}.png`}
      alt=""
      width={width}
      height={height}
      unoptimized
      priority
      className="pointer-events-none object-contain"
      style={{ width, height }}
    />
  );
}
