"use client";

import { useEffect, useState } from "react";
import MonthCalendar, { toDateKey } from "@/components/MonthCalendar";
import { apiFetch } from "@/lib/api";
import { thisMonth, addMonths } from "@/lib/month";

const ATTENDANCE_TYPE = { Present: "present", Absent: "absent", Leave: "leave", WeekOff: "weeklyOff" };
const ATTENDANCE_LABEL = { WeekOff: "Weekly Off" };

// One employee's month at a glance — weekly off, holidays, and each day's
// recorded attendance — for management roles to review next to attendance
// marking and payroll. `refreshKey` re-fetches (e.g. after marking attendance).
export default function EmployeeCalendar({ userId, initialMonth, refreshKey = 0 }) {
  const [cursor, setCursor] = useState(initialMonth ?? thisMonth());
  const [entriesByDate, setEntriesByDate] = useState({});
  const [weeklyOff, setWeeklyOff] = useState(null);
  const [joiningDate, setJoiningDate] = useState(null);
  const [counts, setCounts] = useState({ Present: 0, Absent: 0, Leave: 0 });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    Promise.all([
      apiFetch(`/attendance?month=${cursor.month}&year=${cursor.year}&userId=${userId}`),
      apiFetch(`/holidays?year=${cursor.year}`),
    ])
      .then(([attendanceData, holidayData]) => {
        const map = {};
        for (const h of holidayData.holidays) {
          if (new Date(h.date).getUTCMonth() + 1 === cursor.month) {
            map[toDateKey(h.date)] = { type: "holiday", label: h.name };
          }
        }
        const tally = { Present: 0, Absent: 0, Leave: 0 };
        for (const a of attendanceData.attendance) {
          map[toDateKey(a.date)] = {
            type: ATTENDANCE_TYPE[a.status] ?? "present",
            label: ATTENDANCE_LABEL[a.status] ?? a.status,
          };
          if (a.status in tally) tally[a.status] += 1;
        }
        setEntriesByDate(map);
        setWeeklyOff(attendanceData.weeklyOff ?? null);
        setJoiningDate(attendanceData.joiningDate ?? null);
        setCounts(tally);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [userId, cursor, refreshKey]);

  return (
    <div>
      {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
      <MonthCalendar
        year={cursor.year}
        month={cursor.month}
        onPrev={() => setCursor((c) => addMonths(c, -1))}
        onNext={() => setCursor((c) => addMonths(c, 1))}
        entriesByDate={entriesByDate}
        weeklyOffDay={weeklyOff}
        joiningDate={joiningDate}
        legend={[
          { type: "present", label: "Present" },
          { type: "absent", label: "Absent" },
          { type: "leave", label: "Leave" },
          { type: "holiday", label: "Holiday" },
        ]}
      />
      <p className="mt-2 text-xs text-slate-500">
        This month: {counts.Present} present · {counts.Absent} absent · {counts.Leave} on leave
      </p>
    </div>
  );
}
