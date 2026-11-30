// Notification model for loan payment reminders
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true }, // reference to User._id (string in JWT)
    loanId: { type: mongoose.Schema.Types.ObjectId, ref: "Loan", required: true },
    installmentId: { type: String, default: null }, // null for single-due-date loans
    dueDateKey: { type: String, default: null }, // YYYY-MM-DD in Asia/Kolkata
    // type: 'pre_due' (3 days before) or 'due' (on due date)
    type: { type: String, enum: ["pre_due", "due"], required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Prevent duplicate reminders for the same loan (or installment) and reminder type
notificationSchema.index({ loanId: 1, installmentId: 1, type: 1 }, { unique: true });

module.exports = mongoose.model("Notification", notificationSchema);
