import { minutesToTime } from "../lib/time.js";

// ============================================================
// TIME OPTIONS
// ============================================================

export default function TimeOptions() {
  const options = [];
  for (
    let minute = 0;
    minute < 1440;
    minute += 30
  ) {
    options.push(
      <option
        value={minute}
        key={minute}
      >
        {minutesToTime(minute)}
      </option>

    );
  }
  return options;
}
