const cron = require("node-cron");
const Loan = require("../models/Loan");
const FormalLoan = require("../models/FormalLoan");
const GroupSavings = require("../models/GroupSavings");
const Notification = require("../models/Notification");
const MonthlyReport = require("../models/MonthlyReport");

const {
  TIMEZONE,
  getKolkataDateString,
  getCalendarDayDiff,
  getCurrentMonth,
  getPreviousMonth,
  getMonthLabel,
  formatDisplayDate,
  roundMoney,
} = require("./dateHelpers");

const {
  closeFinishedMonths,
  closeFinishedMonthsForAllUsers,
} = require("./financeService");

// A "pre_due" reminder is created when the due date is 1 to 3 days away
// (normally exactly 3 days before - the extra days only help if the
// server was sleeping on that day). A "due" reminder is created on the due date.
const PRE_DUE_DAYS = 3;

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

function formatAmount(amount) {
  return "₹" + roundMoney(amount).toLocaleString("en-IN");
}

/**
 * Create a single notification if it does not already exist.
 * The unique index (sourceType, sourceId, dueDateKey, type) also blocks duplicates.
 */
async function createNotificationIfNotExists(data) {
  const existing = await Notification.findOne({
    sourceType: data.sourceType,
    sourceId: data.sourceId,
    dueDateKey: data.dueDateKey,
    type: data.type,
  });

  if (existing) {
    return null;
  }

  try {
    const notification = new Notification({
      userId: String(data.userId),
      loanId: data.loanId || null,
      installmentId: null,
      sourceType: data.sourceType,
      sourceId: data.sourceId,
      dueDateKey: data.dueDateKey,
      type: data.type,
      title: data.title,
      message: data.message,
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
 * Builds the reminder message for each kind of record.
 */
function buildMessage(target, daysLeft) {
  const amountText = formatAmount(target.amount);
  const dateText = formatDisplayDate(target.dueDate);

  let when = "today";
  if (daysLeft === 1) {
    when = "tomorrow (" + dateText + ")";
  } else if (daysLeft > 1) {
    when = "in " + daysLeft + " days (" + dateText + ")";
  }

  if (target.sourceType === "Lent") {
    return {
      title: daysLeft === 0 ? "Collection Due Today" : "Upcoming Collection",
      message: amountText + " lent to " + target.name + " is expected to be returned " + when + ".",
    };
  }

  if (target.sourceType === "Borrowed") {
    return {
      title: daysLeft === 0 ? "Repayment Due Today" : "Upcoming Repayment",
      message: "Your repayment of " + amountText + " to " + target.name + " is due " + when + ".",
    };
  }

  if (target.sourceType === "Loan") {
    return {
      title: daysLeft === 0 ? "Loan Installment Due Today" : "Upcoming Loan Installment",
      message: target.name + " installment of " + amountText + " is due " + when + ".",
    };
  }

  return {
    title: daysLeft === 0 ? "Savings Contribution Due Today" : "Upcoming Savings Contribution",
    message: target.name + " contribution of " + amountText + " is due " + when + ".",
  };
}

/**
 * Evaluate one due date and create a reminder when it is 1-3 days away or due today.
 */
async function evaluateDueTarget(target, todayStr) {
  if (!target.dueDate) {
    return null;
  }

  const dueDateStr = getKolkataDateString(target.dueDate);
  if (!dueDateStr) {
    return null;
  }

  const diffDays = getCalendarDayDiff(dueDateStr, todayStr);
  let type = null;

  if (diffDays >= 1 && diffDays <= PRE_DUE_DAYS) {
    type = "pre_due";
  } else if (diffDays === 0) {
    type = "due";
  }

  if (!type) {
    return null;
  }

  const text = buildMessage(target, diffDays);

  return createNotificationIfNotExists({
    userId: target.userId,
    loanId: target.loanId,
    sourceType: target.sourceType,
    sourceId: target.sourceId,
    dueDateKey: dueDateStr,
    type: type,
    title: text.title,
    message: text.message,
  });
}

/**
 * Process reminders for a single Lent / Borrowed loan document.
 * (Name kept for compatibility with existing route code.)
 */
async function processLoanRemindersForLoan(loan, referenceDate = new Date()) {
  if (!loan) {
    return [];
  }

  if (isStatusPaid(loan.status, loan.paidAmount, loan.amount)) {
    return [];
  }

  const todayStr = getKolkataDateString(referenceDate);
  const pending = Number(loan.amount) - Number(loan.paidAmount || 0);

  const notif = await evaluateDueTarget(
    {
      userId: loan.userId,
      loanId: loan._id,
      sourceType: loan.loanType === "Borrowed" ? "Borrowed" : "Lent",
      sourceId: String(loan._id),
      name: loan.personName,
      amount: pending,
      dueDate: loan.dueDate,
    },
    todayStr
  );

  return notif ? [notif] : [];
}

async function processFormalLoanReminders(loan, referenceDate = new Date()) {
  if (!loan || loan.status === "Completed" || !loan.nextDueDate) {
    return [];
  }

  const remaining = Number(loan.totalAmount) - Number(loan.paidAmount || 0);
  if (remaining <= 0) {
    return [];
  }

  // Amount still due for the current installment (supports partial payments)
  const installment = Number(loan.installmentAmount);
  const paid = Number(loan.paidAmount || 0);
  let dueAmount = installment - (paid % installment);
  if (dueAmount > remaining) {
    dueAmount = remaining;
  }

  const notif = await evaluateDueTarget(
    {
      userId: loan.userId,
      sourceType: "Loan",
      sourceId: String(loan._id),
      name: loan.loanName,
      amount: dueAmount,
      dueDate: loan.nextDueDate,
    },
    getKolkataDateString(referenceDate)
  );

  return notif ? [notif] : [];
}

async function processGroupSavingsReminders(group, referenceDate = new Date()) {
  if (!group || group.status === "Completed" || Number(group.remainingPayments) <= 0) {
    return [];
  }

  const notif = await evaluateDueTarget(
    {
      userId: group.userId,
      sourceType: "GroupSavings",
      sourceId: String(group._id),
      name: group.groupName,
      amount: group.paymentAmount,
      dueDate: group.nextPaymentDate,
    },
    getKolkataDateString(referenceDate)
  );

  return notif ? [notif] : [];
}

/**
 * Scan unpaid records (optionally for one user) and generate eligible reminders.
 */
async function processLoanReminders(referenceDate = new Date(), userId) {
  const userFilter = userId ? { userId: String(userId) } : {};
  const createdAll = [];

  const unpaidLoans = await Loan.find(
    Object.assign({}, userFilter, {
      status: { $nin: ["Completed", "completed", "Paid", "paid"] },
      dueDate: { $ne: null },
    })
  );

  for (const loan of unpaidLoans) {
    const created = await processLoanRemindersForLoan(loan, referenceDate);
    createdAll.push(...created);
  }

  const activeFormalLoans = await FormalLoan.find(
    Object.assign({}, userFilter, { status: "Active" })
  );

  for (const loan of activeFormalLoans) {
    const created = await processFormalLoanReminders(loan, referenceDate);
    createdAll.push(...created);
  }

  const activeGroups = await GroupSavings.find(
    Object.assign({}, userFilter, { status: "Active" })
  );

  for (const group of activeGroups) {
    const created = await processGroupSavingsReminders(group, referenceDate);
    createdAll.push(...created);
  }

  return createdAll;
}

/**
 * Tell the user that last month's report is ready (only once per month -
 * the unique index blocks duplicates). Sent only when a closed report exists.
 */
async function notifyReportReady(userId) {
  const lastMonth = getPreviousMonth(getCurrentMonth());

  const report = await MonthlyReport.findOne(
    { userId: String(userId), month: lastMonth },
    { _id: 1 }
  );

  if (!report) {
    return null;
  }

  return createNotificationIfNotExists({
    userId: userId,
    sourceType: "Report",
    sourceId: lastMonth,
    dueDateKey: lastMonth,
    type: "report",
    title: "Monthly Report Ready",
    message: "Your " + getMonthLabel(lastMonth) + " financial report has been closed and is ready to view in Reports.",
  });
}

/**
 * Close finished months for a user and notify when last month's report is ready.
 */
async function closeMonthsAndNotify(userId) {
  const newlyClosed = await closeFinishedMonths(userId);
  await notifyReportReady(userId);
  return newlyClosed;
}

async function runMonthEndClosing() {
  const results = await closeFinishedMonthsForAllUsers();
  let count = 0;

  for (const item of results) {
    count = count + item.closed.length;
    await notifyReportReady(item.userId);
  }

  return count;
}

// Per-user check used when the app polls notifications. This makes sure
// reminders and month-end reports are created even if the server was
// sleeping when the daily scheduler should have run (e.g. on Render).
const lastUserCheck = {};
const USER_CHECK_INTERVAL_MS = 10 * 60 * 1000;

async function runUserChecks(userId) {
  const key = String(userId);
  const now = Date.now();

  if (lastUserCheck[key] && now - lastUserCheck[key] < USER_CHECK_INTERVAL_MS) {
    return;
  }

  lastUserCheck[key] = now;

  try {
    await processLoanReminders(new Date(), key);
    await closeMonthsAndNotify(key);
  } catch (err) {
    console.error("[ReminderScheduler] User check failed:", err.message);
  }
}

/**
 * Upgrade older loan notifications to the new reminder format and remove
 * the old unique index that only supported loans.
 */
async function migrateNotifications() {
  try {
    await Notification.collection.dropIndex("loanId_1_installmentId_1_type_1");
    console.log("[ReminderScheduler] Removed old notification index.");
  } catch (err) {
    // Index does not exist - nothing to do
  }

  const oldNotifications = await Notification.find({
    $or: [{ sourceId: { $exists: false } }, { sourceId: null }],
  });

  for (const item of oldNotifications) {
    let sourceType = "Legacy";
    let sourceId = String(item._id);

    if (item.loanId) {
      const loan = await Loan.findById(item.loanId);
      if (loan) {
        sourceType = loan.loanType === "Borrowed" ? "Borrowed" : "Lent";
        sourceId = String(loan._id);
      }
    }

    item.sourceType = sourceType;
    item.sourceId = sourceId;

    if (!item.title) {
      item.title = "Loan Reminder";
    }

    try {
      await item.save();
    } catch (err) {
      if (err && err.code === 11000) {
        // Same reminder already exists in the new format - keep the record as legacy
        item.sourceType = "Legacy";
        item.sourceId = String(item._id);
        await item.save();
      } else {
        throw err;
      }
    }
  }

  await Notification.syncIndexes();
}

let schedulerTask = null;

async function runDailyJobs(label) {
  try {
    const created = await processLoanReminders(new Date());
    console.log(`[ReminderScheduler] ${label} reminder check completed. Created ${created.length} reminder(s).`);
  } catch (err) {
    console.error(`[ReminderScheduler] Error during ${label} reminder check:`, err);
  }

  try {
    const closedCount = await runMonthEndClosing();
    console.log(`[MonthlyClosing] ${label} closing completed. Closed ${closedCount} new month(s).`);
  } catch (err) {
    console.error(`[MonthlyClosing] Error during ${label} closing:`, err);
  }
}

/**
 * Start the daily node-cron scheduler in Asia/Kolkata timezone and run an initial check.
 */
function startLoanReminderScheduler() {
  if (schedulerTask) {
    return schedulerTask;
  }

  // Run daily at 00:05 AM Asia/Kolkata (reminders + month-end closing on the 1st)
  schedulerTask = cron.schedule(
    "5 0 * * *",
    function () {
      runDailyJobs("Daily");
    },
    {
      timezone: TIMEZONE,
    }
  );

  // Also run once on server startup so restarts never miss today's jobs
  runDailyJobs("Startup");

  return schedulerTask;
}

module.exports = {
  getKolkataDateString,
  getCalendarDayDiff,
  processLoanRemindersForLoan,
  processFormalLoanReminders,
  processGroupSavingsReminders,
  processLoanReminders,
  closeMonthsAndNotify,
  runUserChecks,
  migrateNotifications,
  startLoanReminderScheduler,
};
