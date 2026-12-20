import mongoose from "mongoose";

const employeeProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    phone: { type: String, required: true },
    monthlySalary: { type: Number, required: true },
    joiningDate: { type: Date, required: true },
    // Day of the week this person is off, 0 = Sunday … 6 = Saturday (Date#getUTCDay).
    weeklyOff: { type: Number, min: 0, max: 6, default: 1 },
    // When false the employee gets no paid leave at all — every leave day is unpaid.
    paidLeaveEligible: { type: Boolean, default: true },
    // Paid leave days granted per calendar year; accrues at quota / 12 per completed month.
    paidLeaveQuota: { type: Number, min: 0, default: 21 },
    // Paid leave used outside the system (e.g. before joining the app), keyed by
    // calendar year — counted on top of approved paid-leave attendance.
    paidLeaveManualUsed: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

export default mongoose.models.EmployeeProfile || mongoose.model("EmployeeProfile", employeeProfileSchema);
