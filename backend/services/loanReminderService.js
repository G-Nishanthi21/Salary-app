const cron = require("node-cron");
const Loan = require("../models/Loan");
const Notification = require("../models/Notification");

const TIMEZONE = "Asia/Kolkata";

/**
 * Format a Date or date-string as YYYY-MM-DD in Asia/Kolkata timezone.
 */
function getKolkataDateString(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Calculate calendar day difference (dueDateStr - todayStr) using YYYY-MM-DD strings.
 */
function getCalendarDayDiff(dueDateStr, todayStr) {
  const [dy, dm, dd] = dueDateStr.split("-").map(Number);
  const [ty, tm, td] = todayStr.split("-").map(Number);
  const dueUtc = Date.UTC(dy, dm - 1, dd);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((dueUtc - todayUtc) / (24 * 60 * 60 * 1000));
}

function isStatusPaid(status, paidAmount, totalAmount) {
  const normalized = String(status || "").trim().toLowerCase();
  if (normalized === "completed" || normalized === "paid") {
    return true;
  }
  if (
    paidAmount !== undefined &&
    totalAmount !== undefined &&
    Number(paidAmount) >= Number(totalAmount) &&
    Number(totalAmount) > 0
  ) {
    return true;
  }
  return false;
}

/**
 * Create a single notification if it does not already exist.
 */
async function createReminderIfNotExists({ userId, loanId, installmentId, dueDateKey, type, message }) {
  const existing = await Notification.findOne({
    loanId,
    installmentId: installmentId || null,
    type,
  });

  if (existing) {
    return null;
  }

  try {
    const notification = new Notification({
      userId: String(userId),
      loanId,
      installmentId: installmentId || null,
      dueDateKey,
      type,
      message,
      isRead: false,
    });
    await notification.save();
    return notification;
  } catch (err) {
    // Ignore duplicate key error (E11000) to guarantee idempotency
    if (err && err.code === 11000) {
      return null;
    }
    throw err;
  }
}

/**
 * Evaluate a single due date target (loan or installment) and create at most
 * one reminder for 3 days before or on the due date.
 */
async function evaluateDueTarget({ userId, loanId, installmentId, amount, dueDate, todayStr }) {
  if (!dueDate) {
    return null;
  }

  const dueDateStr = getKolkataDateString(dueDate);
  if (!dueDateStr) {
    return null;
  }

  const diffDays = getCalendarDayDiff(dueDateStr, todayStr);

  if (diffDays === 3) {
    return createReminderIfNotExists({
      userId,
      loanId,
      installmentId,
      dueDateKey: dueDateStr,
      type: "pre_due",
      message: `Your loan payment of ₹${amount} is due in 3 days.`,
    });
  }

  if (diffDays === 0) {
    return createReminderIfNotExists({
      userId,
      loanId,
      installmentId,
      dueDateKey: dueDateStr,
      type: "due",
      message: `Your loan payment of ₹${amount} is due today. Please complete your payment.`,
    });
  }

  // Do not generate 1-day-before, overdue, or other repeated reminders
  return null;
}

/**
 * Process reminders for a single loan document.
 */
async function processLoanRemindersForLoan(loan, referenceDate = new Date()) {
  if (!loan) {
    return [];
  }

  if (isStatusPaid(loan.status, loan.paidAmount, loan.amount)) {
    return [];
  }

  const todayStr = getKolkataDateString(referenceDate);
  const created = [];

  // Support installment loans if an installments array is present on the loan document
  if (Array.isArray(loan.installments) && loan.installments.length > 0) {
    for (let i = 0; i < loan.installments.length; i++) {
      const inst = loan.installments[i];
      if (!inst || inst.isPaid || isStatusPaid(inst.status, inst.paidAmount, inst.amount)) {
        continue;
      }
      const instId = String(inst._id || `inst-${i}`);
      const notif = await evaluateDueTarget({
        userId: loan.userId,
        loanId: loan._id,
        installmentId: instId,
        amount: inst.amount !== undefined ? inst.amount : loan.amount,
        dueDate: inst.dueDate,
        todayStr,
      });
      if (notif) {
        created.push(notif);
      }
    }
    return created;
  }

  // Standard single-due-date loan
  const notif = await evaluateDueTarget({
    userId: loan.userId,
    loanId: loan._id,
    installmentId: null,
    amount: loan.amount,
    dueDate: loan.dueDate,
    todayStr,
  });

  if (notif) {
    created.push(notif);
  }

  return created;
}

/**
 * Scan all unpaid loans with due dates and generate eligible reminders.
 */
async function processLoanReminders(referenceDate = new Date()) {
  const unpaidLoans = await Loan.find({
    status: { $nin: ["Completed", "completed", "Paid", "paid"] },
  });

  const createdAll = [];
  for (const loan of unpaidLoans) {
    const created = await processLoanRemindersForLoan(loan, referenceDate);
    if (created.length > 0) {
      createdAll.push(...created);
    }
  }

  return createdAll;
}

let schedulerTask = null;

/**
 * Start the daily node-cron scheduler in Asia/Kolkata timezone and run an initial check.
 */
function startLoanReminderScheduler() {
  if (schedulerTask) {
    return schedulerTask;
  }

  // Run daily at 00:05 AM Asia/Kolkata
  schedulerTask = cron.schedule(
    "5 0 * * *",
    async () => {
      try {
        const created = await processLoanReminders(new Date());
        console.log(`[LoanReminderScheduler] Daily check completed. Created ${created.length} reminder(s).`);
      } catch (err) {
        console.error("[LoanReminderScheduler] Error during daily check:", err);
      }
    },
    {
      timezone: TIMEZONE,
    }
  );

  // Also run once on server startup so restarts never miss today's reminders
  processLoanReminders(new Date())
    .then((created) => {
      console.log(`[LoanReminderScheduler] Startup check completed. Created ${created.length} reminder(s).`);
    })
    .catch((err) => {
      console.error("[LoanReminderScheduler] Error during startup check:", err);
    });

  return schedulerTask;
}

module.exports = {
  getKolkataDateString,
  getCalendarDayDiff,
  processLoanRemindersForLoan,
  processLoanReminders,
  startLoanReminderScheduler,
};
