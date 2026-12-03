// Central finance calculations for Cresendo.
//
// Every money record is turned into ONE ledger entry with a direction:
//   "in"  -> increases available cash
//   "out" -> decreases available cash
// Dashboard, Transactions, Reports and Month-End Closing all use this ledger,
// so no transaction is ever counted twice.

const Salary = require("../models/Salary");
const Expense = require("../models/Expense");
const OtherIncome = require("../models/OtherIncome");
const Savings = require("../models/Savings");
const Loan = require("../models/Loan");
const FormalLoan = require("../models/FormalLoan");
const GroupSavings = require("../models/GroupSavings");
const GroupSavingsPayment = require("../models/GroupSavingsPayment");
const MonthlyReport = require("../models/MonthlyReport");
const User = require("../models/User");

const {
    getKolkataDateString,
    getKolkataMonth,
    getCurrentMonth,
    isValidMonthString,
    getNextMonth,
    getPreviousMonth,
    getMonthLabel,
    roundMoney
} = require("./dateHelpers");

// Maximum number of past months closed automatically (20 years)
const MAX_MONTHS_TO_CLOSE = 240;

// Ledger "buckets" used for report totals
const BUCKETS = {
    SALARY: "salary",
    OTHER_INCOME: "otherIncome",
    EXPENSE: "expense",
    LENT: "lent",
    LENT_RECEIVED: "lentReceived",
    BORROWED: "borrowed",
    BORROWED_REPAID: "borrowedRepaid",
    LOAN_PAYMENT: "loanPayment",
    GROUP_SAVINGS: "groupSavings",
    SAVINGS: "savings"
};

function createEntry(data) {

    const dateKey = getKolkataDateString(data.date);

    if (!dateKey) {
        return null;
    }

    let month = data.month;

    if (!month || !isValidMonthString(month)) {
        month = dateKey.substring(0, 7);
    }

    return {
        id: data.id,
        recordId: data.recordId,
        source: data.source,
        bucket: data.bucket,
        type: data.type,
        category: data.category,
        title: data.title || data.category,
        description: data.description || "",
        amount: roundMoney(data.amount),
        direction: data.direction,
        date: dateKey,
        month: month
    };
}

function addEntry(list, data) {

    if (!data.amount || Number(data.amount) <= 0) {
        return;
    }

    const entry = createEntry(data);

    if (entry) {
        list.push(entry);
    }
}

// Loads every financial record of a user and builds the ledger
async function loadUserData(userId) {

    const results = await Promise.all([
        Salary.find({ userId: userId }),
        Expense.find({ userId: userId }),
        OtherIncome.find({ userId: userId }),
        Savings.find({ userId: userId }),
        Loan.find({ userId: userId }),
        FormalLoan.find({ userId: userId }),
        GroupSavings.find({ userId: userId }),
        GroupSavingsPayment.find({ userId: userId })
    ]);

    return {
        salaries: results[0],
        expenses: results[1],
        otherIncome: results[2],
        savings: results[3],
        loans: results[4],
        formalLoans: results[5],
        groupSavings: results[6],
        groupPayments: results[7]
    };
}

function buildLedgerFromData(data) {

    const entries = [];

    data.salaries.forEach(function (item) {
        addEntry(entries, {
            id: "salary-" + item._id,
            recordId: String(item._id),
            source: "Salary",
            bucket: BUCKETS.SALARY,
            type: "Income",
            category: "Salary",
            title: "Salary",
            description: item.description,
            amount: item.amount,
            direction: "in",
            date: item.date,
            month: item.salaryMonth
        });
    });

    data.otherIncome.forEach(function (item) {
        addEntry(entries, {
            id: "income-" + item._id,
            recordId: String(item._id),
            source: "OtherIncome",
            bucket: BUCKETS.OTHER_INCOME,
            type: "Income",
            category: item.category || "Other Income",
            title: item.title,
            description: item.description,
            amount: item.amount,
            direction: "in",
            date: item.date
        });
    });

    data.expenses.forEach(function (item) {
        addEntry(entries, {
            id: "expense-" + item._id,
            recordId: String(item._id),
            source: "Expense",
            bucket: BUCKETS.EXPENSE,
            type: "Expense",
            category: item.category,
            title: item.description || item.category,
            description: item.description,
            amount: item.amount,
            direction: "out",
            date: item.date
        });
    });

    data.savings.forEach(function (item) {
        addEntry(entries, {
            id: "savings-" + item._id,
            recordId: String(item._id),
            source: "Savings",
            bucket: BUCKETS.SAVINGS,
            type: "Savings",
            category: "Savings",
            title: "Savings",
            description: item.description,
            amount: item.amount,
            direction: "out",
            date: item.date
        });
    });

    data.loans.forEach(function (loan) {

        const isLent = loan.loanType === "Lent";

        // Money given (Lent) decreases cash, money borrowed increases cash
        addEntry(entries, {
            id: "loan-" + loan._id,
            recordId: String(loan._id),
            source: "Loan",
            bucket: isLent ? BUCKETS.LENT : BUCKETS.BORROWED,
            type: isLent ? "Lent" : "Borrowed",
            category: isLent ? "Money Lent" : "Money Borrowed",
            title: loan.personName,
            description: loan.description,
            amount: loan.amount,
            direction: isLent ? "out" : "in",
            date: loan.date
        });

        (loan.paymentHistory || []).forEach(function (payment) {

            // Money received back increases cash, repaying borrowed money decreases cash
            addEntry(entries, {
                id: "loanpay-" + payment._id,
                recordId: String(loan._id),
                source: "LoanRepayment",
                bucket: isLent ? BUCKETS.LENT_RECEIVED : BUCKETS.BORROWED_REPAID,
                type: isLent ? "Lent Received" : "Borrowed Repaid",
                category: isLent ? "Money Received" : "Borrowed Repayment",
                title: loan.personName,
                description: payment.description,
                amount: payment.amount,
                direction: isLent ? "in" : "out",
                date: payment.date
            });
        });
    });

    data.formalLoans.forEach(function (loan) {

        (loan.payments || []).forEach(function (payment) {

            addEntry(entries, {
                id: "installment-" + payment._id,
                recordId: String(loan._id),
                source: "LoanInstallment",
                bucket: BUCKETS.LOAN_PAYMENT,
                type: "Loan Payment",
                category: loan.loanType,
                title: loan.loanName,
                description: payment.description || loan.lenderName,
                amount: payment.amount,
                direction: "out",
                date: payment.paymentDate
            });
        });
    });

    const groupNames = {};

    data.groupSavings.forEach(function (group) {
        groupNames[String(group._id)] = group.groupName;
    });

    data.groupPayments.forEach(function (payment) {

        // Skip payments of deleted groups
        if (!groupNames[String(payment.groupSavingsId)]) {
            return;
        }

        addEntry(entries, {
            id: "group-" + payment._id,
            recordId: String(payment.groupSavingsId),
            source: "GroupSavings",
            bucket: BUCKETS.GROUP_SAVINGS,
            type: "Group Savings",
            category: "Group Savings",
            title: groupNames[String(payment.groupSavingsId)],
            description: payment.description,
            amount: payment.amount,
            direction: "out",
            date: payment.paymentDate
        });
    });

    entries.sort(function (a, b) {

        if (a.date < b.date) {
            return -1;
        }

        if (a.date > b.date) {
            return 1;
        }

        return 0;
    });

    return entries;
}

async function buildLedger(userId) {
    const data = await loadUserData(userId);
    return buildLedgerFromData(data);
}

function emptyTotals() {
    return {
        salary: 0,
        otherIncome: 0,
        expense: 0,
        lent: 0,
        lentReceived: 0,
        borrowed: 0,
        borrowedRepaid: 0,
        loanPayment: 0,
        groupSavings: 0,
        savings: 0,
        moneyIn: 0,
        moneyOut: 0
    };
}

function addToTotals(totals, entry) {

    totals[entry.bucket] = totals[entry.bucket] + entry.amount;

    if (entry.direction === "in") {
        totals.moneyIn = totals.moneyIn + entry.amount;
    } else {
        totals.moneyOut = totals.moneyOut + entry.amount;
    }
}

// Builds the full report of one month from the ledger
function summarizeMonth(entries, month) {

    let openingBalance = 0;
    const totals = emptyTotals();
    const categoryMap = {};
    const monthEntries = [];

    entries.forEach(function (entry) {

        if (entry.month < month) {

            if (entry.direction === "in") {
                openingBalance = openingBalance + entry.amount;
            } else {
                openingBalance = openingBalance - entry.amount;
            }

        } else if (entry.month === month) {

            addToTotals(totals, entry);
            monthEntries.push(entry);

            if (entry.bucket === BUCKETS.EXPENSE) {

                if (!categoryMap[entry.category]) {
                    categoryMap[entry.category] = { category: entry.category, amount: 0, count: 0 };
                }

                categoryMap[entry.category].amount = categoryMap[entry.category].amount + entry.amount;
                categoryMap[entry.category].count = categoryMap[entry.category].count + 1;
            }
        }
    });

    const categorySummary = [];

    Object.keys(categoryMap).forEach(function (key) {
        categorySummary.push({
            category: categoryMap[key].category,
            amount: roundMoney(categoryMap[key].amount),
            count: categoryMap[key].count
        });
    });

    categorySummary.sort(function (a, b) {
        return b.amount - a.amount;
    });

    const netCashFlow = totals.moneyIn - totals.moneyOut;

    // This month only: income of the month minus expenses of the month.
    // It never includes money carried over from previous months.
    const monthBalance = (totals.salary + totals.otherIncome) - totals.expense;

    const transactions = monthEntries.map(function (entry) {
        return {
            date: entry.date,
            type: entry.type,
            category: entry.category,
            title: entry.title,
            description: entry.description,
            amount: entry.amount,
            direction: entry.direction
        };
    });

    return {
        month: month,
        monthLabel: getMonthLabel(month),
        openingBalance: roundMoney(openingBalance),
        totalSalary: roundMoney(totals.salary),
        otherIncome: roundMoney(totals.otherIncome),
        totalIncome: roundMoney(totals.salary + totals.otherIncome),
        totalExpenses: roundMoney(totals.expense),
        monthBalance: roundMoney(monthBalance),
        moneyLent: roundMoney(totals.lent),
        lentReceived: roundMoney(totals.lentReceived),
        moneyBorrowed: roundMoney(totals.borrowed),
        borrowedRepaid: roundMoney(totals.borrowedRepaid),
        loanPayments: roundMoney(totals.loanPayment),
        groupSavingsContributions: roundMoney(totals.groupSavings),
        otherSavings: roundMoney(totals.savings),
        totalMoneyIn: roundMoney(totals.moneyIn),
        totalMoneyOut: roundMoney(totals.moneyOut),
        netCashFlow: roundMoney(netCashFlow),
        closingBalance: roundMoney(openingBalance + netCashFlow),
        categorySummary: categorySummary,
        transactions: transactions
    };
}

// Outstanding balances that continue across months
function calculateOutstanding(data) {

    let lentPending = 0;
    let borrowedPending = 0;
    let loanOutstanding = 0;
    let activeLoans = 0;
    let groupSavingsRemaining = 0;
    let activeGroups = 0;

    data.loans.forEach(function (loan) {

        let pending = Number(loan.amount) - Number(loan.paidAmount || 0);

        if (pending < 0) {
            pending = 0;
        }

        if (loan.loanType === "Lent") {
            lentPending = lentPending + pending;
        } else if (loan.loanType === "Borrowed") {
            borrowedPending = borrowedPending + pending;
        }
    });

    data.formalLoans.forEach(function (loan) {

        let remaining = Number(loan.totalAmount) - Number(loan.paidAmount || 0);

        if (remaining < 0) {
            remaining = 0;
        }

        loanOutstanding = loanOutstanding + remaining;

        if (loan.status !== "Completed") {
            activeLoans = activeLoans + 1;
        }
    });

    data.groupSavings.forEach(function (group) {

        groupSavingsRemaining = groupSavingsRemaining +
            (Number(group.remainingPayments || 0) * Number(group.paymentAmount || 0));

        if (group.status !== "Completed") {
            activeGroups = activeGroups + 1;
        }
    });

    return {
        lentPending: roundMoney(lentPending),
        borrowedPending: roundMoney(borrowedPending),
        loanOutstanding: roundMoney(loanOutstanding),
        activeLoans: activeLoans,
        groupSavingsRemaining: roundMoney(groupSavingsRemaining),
        activeGroups: activeGroups
    };
}

function calculateAvailableBalance(entries) {

    let balance = 0;

    entries.forEach(function (entry) {

        if (entry.direction === "in") {
            balance = balance + entry.amount;
        } else {
            balance = balance - entry.amount;
        }
    });

    return roundMoney(balance);
}

// ---------------- MONTH-END CLOSING ----------------

// List of months from the first transaction month up to (and including) lastMonth
function getMonthsToClose(entries, lastMonth) {

    const months = [];

    if (entries.length === 0) {
        return months;
    }

    let firstMonth = entries[0].month;

    entries.forEach(function (entry) {
        if (entry.month < firstMonth) {
            firstMonth = entry.month;
        }
    });

    let earliestAllowed = lastMonth;

    for (let i = 1; i < MAX_MONTHS_TO_CLOSE; i++) {
        earliestAllowed = getPreviousMonth(earliestAllowed);
    }

    let month = firstMonth;

    if (month < earliestAllowed) {
        month = earliestAllowed;
    }

    while (month <= lastMonth) {
        months.push(month);
        month = getNextMonth(month);
    }

    return months;
}

// Closes (or re-calculates) every finished month of a user.
// Uses upsert with a unique index, so a month is never closed twice.
// Returns the list of months that were closed for the first time.
async function closeFinishedMonths(userId) {

    const entries = await buildLedger(userId);
    const lastClosedMonth = getPreviousMonth(getCurrentMonth());
    const months = getMonthsToClose(entries, lastClosedMonth);

    if (months.length === 0) {
        return [];
    }

    const existing = await MonthlyReport.find(
        { userId: String(userId) },
        { month: 1 }
    );

    const existingMonths = {};

    existing.forEach(function (report) {
        existingMonths[report.month] = true;
    });

    const now = new Date();
    const operations = [];
    const newlyClosed = [];

    months.forEach(function (month) {

        const summary = summarizeMonth(entries, month);
        const setData = Object.assign({}, summary, {
            status: "Closed",
            lastCalculatedAt: now
        });

        if (!existingMonths[month]) {
            newlyClosed.push(month);
        }

        operations.push({
            updateOne: {
                filter: { userId: String(userId), month: month },
                update: {
                    $set: setData,
                    $setOnInsert: { closedAt: now }
                },
                upsert: true
            }
        });
    });

    try {
        await MonthlyReport.bulkWrite(operations, { ordered: false, throwOnValidationError: true });
    } catch (error) {
        // Duplicate key errors can happen if two closings run at the same time.
        // The unique index already protects us, so they are safe to ignore.
        if (!(error && (error.code === 11000 || (error.writeErrors && error.writeErrors.every(function (e) { return e.code === 11000; }))))) {
            throw error;
        }
    }

    return newlyClosed;
}

// Called after any transaction is added, edited or deleted.
// If the transaction belongs to an already closed month, the stored
// reports are re-calculated in the background.
function afterFinanceChange(userId, dates) {

    const currentMonth = getCurrentMonth();
    let needsRefresh = false;

    (dates || []).forEach(function (date) {

        let month = null;

        if (typeof date === "string" && isValidMonthString(date)) {
            month = date;
        } else {
            month = getKolkataMonth(date);
        }

        if (month && month < currentMonth) {
            needsRefresh = true;
        }
    });

    if (!needsRefresh) {
        return;
    }

    closeFinishedMonths(userId).catch(function (error) {
        console.error("[MonthlyClosing] Refresh failed:", error.message);
    });
}

async function closeFinishedMonthsForAllUsers() {

    const users = await User.find({}, { _id: 1 });
    const result = [];

    for (const user of users) {

        try {
            const closed = await closeFinishedMonths(String(user._id));
            result.push({ userId: String(user._id), closed: closed });
        } catch (error) {
            console.error("[MonthlyClosing] Error for user", String(user._id), error.message);
        }
    }

    return result;
}

module.exports = {
    BUCKETS,
    loadUserData,
    buildLedgerFromData,
    buildLedger,
    summarizeMonth,
    calculateOutstanding,
    calculateAvailableBalance,
    closeFinishedMonths,
    closeFinishedMonthsForAllUsers,
    afterFinanceChange
};
