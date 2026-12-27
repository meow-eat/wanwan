import { SectionLabel } from "@/components/ui/SectionLabel";
import { Sheet } from "@/components/ui/Sheet";
import { copy } from "@/copy";
import type { Member } from "@/features/avatar/components/MemberFace";
import { MemberList } from "@/features/avatar/components/MemberList";

const t = copy.poll;

type Props = {
  title: string;
  userId: string;
  free: Member[];
  /** Null when nobody was checked: a date that is over, or a deleted group. */
  busy: Member[] | null;
  onClose: () => void;
};

/** The names behind the two counts of one date. Nothing says why someone is Busy. */
export function WhoSheet({ title, userId, free, busy, onClose }: Props) {
  const lists = [
    { heading: t.canMake, members: free },
    ...(busy ? [{ heading: t.cannotMake, members: busy }] : []),
  ];
  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="flex max-h-[60dvh] flex-col gap-4 overflow-y-auto">
        {lists.map(({ heading, members }) => (
          <section key={heading} className="flex flex-col gap-2">
            <SectionLabel as="h3">
              {heading} · {members.length}
            </SectionLabel>
            {members.length > 0 ? (
              <MemberList members={members} userId={userId} />
            ) : (
              <p className="text-text-muted text-body">{t.nobody}</p>
            )}
          </section>
        ))}
      </div>
    </Sheet>
  );
}
