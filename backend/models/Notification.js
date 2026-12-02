// Notification model for payment reminders and monthly report alerts
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // reference to User._id (string in JWT)

    // Kept for older loan reminders. Set for Lent / Borrowed reminders.
    loanId: { type: mongoose.Schema.Types.ObjectId, ref: "Loan", default: null },
    installmentId: { type: String, default: null },

    // What the reminder is about: "Lent", "Borrowed", "Loan", "GroupSavings", "Report", "Legacy"
    sourceType: { type: String },
    // _id of the record (or "YYYY-MM" for reports)
    sourceId: { type: String },

    dueDateKey: { type: String, default: null }, // YYYY-MM-DD in Asia/Kolkata (or YYYY-MM for reports)

    // 'pre_due' (before the due date), 'due' (on the due date), 'report' (monthly report ready)
    type: { type: String, enum: ["pre_due", "due", "report"], required: true },

    title: { type: String, default: "Reminder" },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate reminders for the same record, due date and reminder type
notificationSchema.index(
  { sourceType: 1, sourceId: 1, dueDateKey: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: { sourceId: { $type: "string" } },
    name: "unique_reminder_per_due_date",
  }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
