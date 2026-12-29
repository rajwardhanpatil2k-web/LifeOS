export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export function parseClock(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || "").trim());
  if (!match) return { hour: 1, minute: 0 };
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return { hour: 1, minute: 0 };
  return { hour, minute };
}

export function formatClock(value) {
  const { hour, minute } = parseClock(value);
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function clockValue(hour, minute) {
  const safeHour = ((hour % 24) + 24) % 24;
  const safeMinute = ((minute % 60) + 60) % 60;
  return `${String(safeHour).padStart(2, "0")}:${String(safeMinute).padStart(2, "0")}`;
}

// Before the sheet-change time, the list is still the previous weekday.
// This clock is separate from the alarm.
export function currentWeekday(now = new Date(), alarmTime = "01:00") {
  const { hour, minute } = parseClock(alarmTime);
  const date = new Date(now.getTime());
  const nowMinutes = date.getHours() * 60 + date.getMinutes();
  const rollMinutes = hour * 60 + minute;
  if (nowMinutes < rollMinutes) date.setDate(date.getDate() - 1);
  return date.getDay();
}

export function nextAlarmAt(now = new Date(), alarmTime = "01:00") {
  const { hour, minute } = parseClock(alarmTime);
  const date = new Date(now.getTime());
  date.setHours(hour, minute, 0, 0);
  if (date.getTime() <= now.getTime()) date.setDate(date.getDate() + 1);
  return date.getTime();
}

export function weekdayAtNextAlarm(now = new Date(), alarmTime = "01:00") {
  return currentWeekday(new Date(nextAlarmAt(now, alarmTime)), alarmTime);
}
