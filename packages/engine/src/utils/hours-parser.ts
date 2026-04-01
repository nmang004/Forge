const DAY_MAP: Record<string, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday",
  fri: "Friday", sat: "Saturday", sun: "Sunday",
  monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday",
  thursday: "Thursday", friday: "Friday", saturday: "Saturday", sunday: "Sunday",
};

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export interface OpeningHoursSpec {
  "@type": "OpeningHoursSpecification";
  dayOfWeek: string[];
  opens: string;
  closes: string;
}

/**
 * Parse a human-readable hours string into structured OpeningHoursSpecification.
 * Returns null if the string can't be parsed.
 */
export function parseOpeningHours(hours: string | null): OpeningHoursSpec | null {
  if (!hours) return null;
  const h = hours.trim().toLowerCase();

  // Handle 24/7
  if (h === "24/7" || h === "24 hours") {
    return {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [...DAY_ORDER],
      opens: "00:00",
      closes: "23:59",
    };
  }

  // Pattern: "Mon-Fri 8am-5pm" or "Monday-Saturday 8:30-17:00"
  const match = h.match(/^(\w+)\s*[-–]\s*(\w+)\s+(\d{1,2}(?::\d{2})?)\s*(am|pm)?\s*[-–]\s*(\d{1,2}(?::\d{2})?)\s*(am|pm)?$/i);
  if (!match) return null;

  const [, startDay, endDay, opensRaw, opensPeriod, closesRaw, closesPeriod] = match;

  const startDayFull = DAY_MAP[startDay.toLowerCase()];
  const endDayFull = DAY_MAP[endDay.toLowerCase()];
  if (!startDayFull || !endDayFull) return null;

  const startIdx = DAY_ORDER.indexOf(startDayFull);
  const endIdx = DAY_ORDER.indexOf(endDayFull);
  if (startIdx === -1 || endIdx === -1 || startIdx > endIdx) return null;

  const dayOfWeek = DAY_ORDER.slice(startIdx, endIdx + 1);

  const opens = formatTime(opensRaw, opensPeriod);
  const closes = formatTime(closesRaw, closesPeriod);
  if (!opens || !closes) return null;

  return { "@type": "OpeningHoursSpecification", dayOfWeek, opens, closes };
}

function formatTime(raw: string, period?: string): string | null {
  let [hoursStr, minutesStr] = raw.split(":");
  let hours = parseInt(hoursStr, 10);
  const minutes = parseInt(minutesStr || "0", 10);

  if (isNaN(hours)) return null;

  if (period) {
    if (period.toLowerCase() === "pm" && hours < 12) hours += 12;
    if (period.toLowerCase() === "am" && hours === 12) hours = 0;
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
