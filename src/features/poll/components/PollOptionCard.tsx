import { Chip } from "@/components/ui/Chip";
import { TextButton } from "@/components/ui/TextButton";
import { copy } from "@/copy";
import { type Member, MemberFace } from "@/features/avatar/components/MemberFace";
import { cn } from "@/lib/cn";

import type { optionLabel } from "../format";
import type { BoardOption } from "../server/vote-service";
import { PollCheckbox } from "./PollCheckbox";
import { PollDateTile } from "./PollDateTile";

const t = copy.poll;
const facesShown = 4;

type Props = {
  option: BoardOption;
  label: ReturnType<typeof optionLabel>;
  free: Member[];
  leading: boolean;
  ticked: boolean;
  closed: boolean;
  onTick: (ticked: boolean) => void;
  onWho: () => void;
  /** Only for the person who picks. */
  onPick?: () => void;
};

function Headline({ free, leading, past }: { free: number; leading: boolean; past: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-1.5">
      <span className="text-row font-extrabold">{t.free(free)}</span>
      {leading && <Chip tone="success">{t.mostVotes}</Chip>}
      {past && <Chip tone="muted">{t.over}</Chip>}
    </p>
  );
}

/** How the card stands out: the leading date, one you are Busy on, one that is over. */
const cardClass = (option: BoardOption, leading: boolean) =>
  cn(
    "rounded-card flex items-center gap-3 p-3",
    leading ? "border-accent border-2" : "border-border border",
    option.youBusy ? "bg-surface-muted" : "bg-surface",
    option.past && "opacity-60",
  );

/** Who ticked the date and how many are Busy; a tap names them. */
function Faces({
  label,
  free,
  busy,
  onClick,
}: {
  label: string;
  free: Member[];
  /** Null when nobody was checked. */
  busy: number | null;
  onClick: () => void;
}) {
  // With no tick and no count there is nothing to open.
  if (busy === null && free.length === 0) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      // The unseen `after` box makes the row as easy to tap as a button without making it taller.
      // The least height keeps the tap area at full size with no faces in the row.
      className="min-h-avatar-sm min-w-touch relative mt-auto flex items-center gap-2 text-left after:absolute after:inset-x-0 after:-inset-y-2.5"
    >
      {free.length > 0 && (
        <span aria-hidden className="flex flex-none gap-0.5">
          {free.slice(0, facesShown).map((member) => (
            <MemberFace key={member.userId} member={member} size="sm" />
          ))}
        </span>
      )}
      {busy !== null && <span className="text-text-muted text-meta">{t.busy(busy)}</span>}
      {/* Added after what is seen, so the name of the button still starts with its words. */}
      <span className="sr-only">. {t.whoCan(label)}</span>
    </button>
  );
}

export function PollOptionCard(props: Props) {
  const { option, label, free, leading, ticked, closed } = props;
  return (
    <li className={cardClass(option, leading)}>
      <PollDateTile
        weekday={label.weekday}
        day={label.day}
        soft={!leading}
        className="justify-center self-stretch"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 self-stretch">
        <Headline free={free.length} leading={leading} past={option.past} />
        <p className="text-text-muted text-small">
          {label.text}
          {label.zoneNote && <span className="block">{label.zoneNote}</span>}
          {option.youBusy && <span className="sr-only">{t.youAreBusy}</span>}
        </p>
        <Faces
          label={label.text}
          free={free}
          busy={option.past || closed ? null : option.busyIds.length}
          onClick={props.onWho}
        />
      </div>
      {!option.past && (
        <div className="flex flex-none flex-col items-center">
          <PollCheckbox
            checked={ticked}
            disabled={closed}
            label={t.tick(label.text)}
            onChange={props.onTick}
          />
          {props.onPick && (
            <TextButton
              className="text-accent min-w-touch underline"
              aria-label={t.pickName(label.text)}
              onClick={props.onPick}
            >
              {t.pickThis}
            </TextButton>
          )}
        </div>
      )}
    </li>
  );
}
