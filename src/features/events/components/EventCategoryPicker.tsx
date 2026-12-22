import { ChoiceChips } from "@/components/ui/ChoiceChips";
import { copy } from "@/copy";
import { categoryStyle } from "@/features/categories/components/category-style";

import type { PickableCategory } from "../hooks/use-group-categories";

const NONE = "";

/** Every category in its own colour, in one row that scrolls. Tap the picked one again for none. */
export function EventCategoryPicker({
  categories,
  value,
  onChange,
  isLoading,
  failed,
}: {
  categories: PickableCategory[];
  value: string | null;
  onChange: (id: string | null) => void;
  isLoading: boolean;
  failed: boolean;
}) {
  if (isLoading) {
    return (
      <p role="status" className="text-text-muted text-body">
        {copy.events.loadingCategories}
      </p>
    );
  }
  if (failed) return <p className="text-danger text-body">{copy.events.groupsLoadFailed}</p>;
  const options = categories.map((category) => ({
    value: category.id,
    label: category.name,
    tint: categoryStyle[category.color].chip,
  }));
  return (
    <ChoiceChips
      name="category"
      label={copy.events.category}
      options={options}
      value={value ?? NONE}
      onChange={(next) => onChange(next === NONE ? null : next)}
      clearedValue={NONE}
      scroll
    />
  );
}
