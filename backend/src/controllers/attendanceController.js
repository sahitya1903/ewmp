import Attendance from "../models/Attendance.js";
import EmployeeProfile from "../models/EmployeeProfile.js";
import DailyWorkUpdate from "../models/DailyWorkUpdate.js";
import { isManagementRole } from "../lib/roleCategory.js";
import { startOfDay, isValidDate } from "../lib/dates.js";
import { getHolidaySet, getWeeklyOff, isWorkingDay } from "../lib/workingDays.js";

export async function markAttendance(req, res) {
  const { userId, date, status: requestedStatus } = req.body;

  if (!userId || !date || !requestedStatus) {
    return res.status(400).json({ error: "userId, date, and status are required" });
  }
  if (!["Present", "Absent", "WeekOff", "PaidLeave"].includes(requestedStatus)) {
    return res.status(400).json({ error: "status must be Present, Absent, WeekOff or PaidLeave" });
  }
  // "PaidLeave" is stored as a Leave record flagged paid, so it flows through the
  // same balance and salary logic as approved paid leave.
  const isPaidLeave = requestedStatus === "PaidLeave";
  const status = isPaidLeave ? "Leave" : requestedStatus;

  if (!isValidDate(date)) {
    return res.status(400).json({ error: "date must be a valid date" });
  }

  const day = startOfDay(date);
  if (day > startOfDay()) {
    return res.status(400).json({ error: "Attendance can't be marked for a future date" });
  }

  const holidaySet = await getHolidaySet(day, new Date(day.getTime() + 86400000));
  // Someone can work on their usual day off (Present) and take a different day
  // off instead (WeekOff), so both are allowed on any date; Absent makes no
  // sense on a weekly off or holiday.
  if ((status === "Absent" || isPaidLeave) && !isWorkingDay(day, holidaySet, await getWeeklyOff(userId))) {
    return res.status(400).json({
      error: `That date is a weekly off or holiday — it can't be marked ${isPaidLeave ? "Paid Leave" : "Absent"}`,
    });
  }

  const attendance = await Attendance.findOneAndUpdate(
    { user: userId, date: day },
    {
      $set: { status, markedBy: req.user.sub, ...(isPaidLeave && { paidLeave: true }) },
      $unset: { leaveRequest: "" },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  // Marking someone Absent or on their week off contradicts any work update they
  // already submitted for that day — clear it so the day doesn't show both.
  if (status === "Absent" || status === "WeekOff" || status === "Leave") {
    await DailyWorkUpdate.deleteOne({ user: userId, date: day });
  }

  res.json({ attendance });
}

export async function listAttendance(req, res) {
  const { month, year, userId } = req.query;

  const filter = {};

  if (!(await isManagementRole(req.user.role))) {
    filter.user = req.user.sub;
  } else if (userId) {
    filter.user = userId;
  }

  if (month && year) {
    const start = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
    const end = new Date(Date.UTC(Number(year), Number(month), 1));
    filter.date = { $gte: start, $lt: end };
  }

  const attendance = await Attendance.find(filter)
    .populate("user", "employeeId name")
    .sort({ date: 1 });

  // When looking at one person, include their weekly off and joining date so the
  // calendar can shade it without a second request.
  const profile = filter.user
    ? await EmployeeProfile.findOne({ user: filter.user }).select("weeklyOff joiningDate")
    : null;

  res.json({
    attendance,
    weeklyOff: filter.user ? profile?.weeklyOff ?? 1 : null,
    joiningDate: profile?.joiningDate ?? null,
  });
}
