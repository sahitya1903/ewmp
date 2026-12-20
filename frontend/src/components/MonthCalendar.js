"use client";

import { MONTH_NAMES } from "@/lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dateKey(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function toDateKey(value) {
  const d = new Date(value);
  return dateKey(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

function buildMonthGrid(year, month) {
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startWeekday = firstDay.getUTCDay();

  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

const ENTRY_STYLES = {
  holiday: "border-amber-300 bg-amber-50 text-amber-800",
  leave: "border-blue-300 bg-blue-50 text-blue-800",
  present: "border-emerald-300 bg-emerald-50 text-emerald-800",
  absent: "border-red-300 bg-red-50 text-red-800",
  notice: "border-violet-300 bg-violet-50 text-violet-800",
  weeklyOff: "border-slate-500 bg-slate-400 text-slate-900",
};

const WEEKLY_OFF_ENTRY = { type: "weeklyOff", label: "Weekly Off" };

// weeklyOffDay is the viewed person's day off (0 = Sunday … 6 = Saturday, same
// as the backend's EmployeeProfile.weeklyOff); leave it null for a calendar that
// isn't about one person, so no weekday is shaded.
export default function MonthCalendar({
  year,
  month,
  onPrev,
  onNext,
  entriesByDate = {},
  legend,
  weeklyOffDay = null,
  joiningDate = null,
}) {
  const weeks = buildMonthGrid(year, month);
  // Nothing is a weekly off before the person joined.
  const joinKey = joiningDate ? toDateKey(joiningDate) : null;
  const fullLegend = legend && weeklyOffDay !== null ? [...legend, WEEKLY_OFF_ENTRY] : legend;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onPrev}
          className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
        >
          ← Prev
        </button>
        <h3 className="text-sm font-semibold text-slate-900">
          {MONTH_NAMES[month - 1]} {year}
        </h3>
        <button
          type="button"
          onClick={onNext}
          className="rounded px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
        >
          Next →
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weeks.flatMap((week, wi) =>
          week.map((day, di) => {
            if (day === null) return <div key={`${wi}-${di}`} />;
            const key = dateKey(year, month, day);
            const isWeeklyOff =
              weeklyOffDay !== null &&
              (joinKey === null || key >= joinKey) &&
              new Date(Date.UTC(year, month - 1, day)).getUTCDay() === weeklyOffDay;
            const entry = entriesByDate[key] ?? (isWeeklyOff ? WEEKLY_OFF_ENTRY : undefined);
            return (
              <div
                key={key}
                title={entry?.label}
                className={`flex h-12 min-w-0 flex-col items-start overflow-hidden rounded border px-1 py-0.5 text-left text-xs ${
                  entry ? ENTRY_STYLES[entry.type] : "border-slate-100"
                }`}
              >
                <span className="font-medium text-slate-700">{day}</span>
                {entry && (
                  <span className="mt-auto block w-full truncate text-[10px] leading-tight">{entry.label}</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {fullLegend && (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
          {fullLegend.map((item) => (
            <span key={item.type} className="flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full border ${ENTRY_STYLES[item.type]}`} />
              {item.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
