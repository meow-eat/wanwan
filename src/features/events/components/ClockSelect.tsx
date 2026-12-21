import { Select } from "@/components/ui/Input";
import { copy } from "@/copy";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, hour) => pad(hour));
/** Five-minute steps are enough to pick; a minute set another way is added to the list. */
const MINUTE_STEP = 5;
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, i) => pad(i * MINUTE_STEP));

/** Two selects instead of the browser's time input, which shows AM/PM on some phones (24 hours here). */
export function ClockSelect({
  label,
  value,
  onChange,
}: {
  /** "Starts" or "Ends": the word each select carries for screen readers. */
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [hour = "00", minute = "00"] = value.split(":");
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort();
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <Select
        aria-label={`${label} ${copy.events.hour}`}
        value={hour}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
      >
        {HOURS.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </Select>
      <Select
        aria-label={`${label} ${copy.events.minute}`}
        value={minute}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
      >
        {minutes.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </Select>
    </div>
  );
}
