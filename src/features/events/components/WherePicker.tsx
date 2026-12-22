import { ChoiceChips } from "@/components/ui/ChoiceChips";
import { copy } from "@/copy";
import type { GroupColor } from "@/domain/enums";
import { groupChipClass } from "@/features/groups/components/colors";

export type WhereGroup = { id: string; name: string; kind: "duo" | "friends"; color: GroupColor };

/** "With my person" is the closest choice after "Just me", so the duo goes before the friends groups. */
const inOrder = (groups: WhereGroup[]) => [
  ...groups.filter((group) => group.kind === "duo"),
  ...groups.filter((group) => group.kind !== "duo"),
];

/** A person is "Just me", or one of their groups in the group's own colour. A duo (my person) comes first, then the friends groups. */
export function WherePicker({
  groups,
  value,
  onChange,
}: {
  groups: WhereGroup[];
  value: string | null;
  onChange: (groupId: string | null) => void;
}) {
  // Radio values are strings, and "" stands for "Just me" (a group id is never empty).
  const options = [
    { value: "", label: copy.events.justMe },
    ...inOrder(groups).map((group) => ({
      value: group.id,
      label: group.kind === "duo" ? copy.events.us : group.name,
      tint: groupChipClass[group.color],
    })),
  ];
  return (
    <ChoiceChips
      name="where"
      label={copy.events.whoFor}
      options={options}
      value={value ?? ""}
      onChange={(next) => onChange(next === "" ? null : next)}
    />
  );
}
