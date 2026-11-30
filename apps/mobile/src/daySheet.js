export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const DAY_ROLL_HOUR = 1;

function pad(value) {
  return String(value).padStart(2, "0");
}

export function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// The sheet belongs to the previous calendar day until 1:00 AM.
export function lifeDate(now = new Date()) {
  const date = new Date(now.getTime());
  if (date.getHours() < DAY_ROLL_HOUR) date.setDate(date.getDate() - 1);
  return dateKey(date);
}

export function parseDateKey(key) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ""));
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (dateKey(date) !== key) return null;
  return date;
}

export function weekdayIndex(key) {
  const date = parseDateKey(key);
  return date ? date.getDay() : 0;
}

export function weekKeys(anchorKey) {
  const anchor = parseDateKey(anchorKey) || new Date();
  const sunday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - anchor.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + index);
    return dateKey(date);
  });
}

export function formatSheetTitle(key) {
  const date = parseDateKey(key);
  if (!date) return "Today";
  const month = date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  return `${DAY_NAMES[date.getDay()]} · ${month}`;
}
