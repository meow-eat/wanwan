import type { ReactNode } from "react";

import { Mascot, type MascotName } from "./Mascot";

type Props = {
  mascot: MascotName;
  title: string;
  body: string;
  children?: ReactNode;
  /** h1 when it is the whole page, h2 under an existing page title. */
  heading?: "h1" | "h2";
};

export function EmptyState({ mascot, title, body, children, heading: Heading = "h1" }: Props) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2.5 px-8 py-8 text-center">
      <Mascot name={mascot} size="empty" />
      <Heading className="text-title mt-2">{title}</Heading>
      <p className="text-text-muted text-body">{body}</p>
      {children && <div className="mt-3.5 flex w-full flex-col gap-2.5">{children}</div>}
    </div>
  );
}
