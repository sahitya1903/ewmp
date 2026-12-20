import Holiday from "../models/Holiday.js";
import EmployeeProfile from "../models/EmployeeProfile.js";

// Monday, unless an employee's profile says otherwise.
export const DEFAULT_WEEKLY_OFF = 1;

// Each employee has their own weekly off (0 = Sunday … 6 = Saturday) — every
// other day is a working day unless it's a declared Holiday.
export function isWeeklyOff(date, weeklyOff = DEFAULT_WEEKLY_OFF) {
  return date.getUTCDay() === weeklyOff;
}

export async function getWeeklyOff(userId) {
  const profile = await EmployeeProfile.findOne({ user: userId }).select("weeklyOff");
  return profile?.weeklyOff ?? DEFAULT_WEEKLY_OFF;
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

export async function getHolidaySet(start, end) {
  const holidays = await Holiday.find({ date: { $gte: start, $lt: end } });
  return new Set(holidays.map((h) => dateKey(h.date)));
}

export function isWorkingDay(date, holidaySet, weeklyOff = DEFAULT_WEEKLY_OFF) {
  return !isWeeklyOff(date, weeklyOff) && !holidaySet.has(dateKey(date));
}

export function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
