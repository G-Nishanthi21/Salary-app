const express = require("express");

const auth = require("../middlewaree/auth");
const {
    loadUserData,
    buildLedgerFromData,
    summarizeMonth,
    calculateOutstanding,
    calculateAvailableBalance
} = require("../services/financeService");
const {
    getCurrentMonth,
    isValidMonthString,
    getMonthLabel,
    roundMoney
} = require("../services/dateHelpers");

const router = express.Router();


// Dashboard Summary
// Optional query: ?month=YYYY-MM (default: current month in Asia/Kolkata)

router.get("/summary", auth, async function (req, res) {

    try {

        let month = req.query.month;

        if (!month) {
            month = getCurrentMonth();
        }

        if (!isValidMonthString(month)) {

            return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM"
            });

        }

        const data = await loadUserData(req.userId);
        const entries = buildLedgerFromData(data);
        const monthSummary = summarizeMonth(entries, month);
        const outstanding = calculateOutstanding(data);
        const availableBalance = calculateAvailableBalance(entries);

        // All-time totals (kept for older screens that use them)
        let totalSalary = 0;
        let totalOtherIncome = 0;
        let totalExpenses = 0;
        let totalSavings = 0;
        let totalGroupSavings = 0;
        let totalLoanPayments = 0;

        entries.forEach(function (entry) {

            if (entry.bucket === "salary") {
                totalSalary = totalSalary + entry.amount;
            } else if (entry.bucket === "otherIncome") {
                totalOtherIncome = totalOtherIncome + entry.amount;
            } else if (entry.bucket === "expense") {
                totalExpenses = totalExpenses + entry.amount;
            } else if (entry.bucket === "savings") {
                totalSavings = totalSavings + entry.amount;
            } else if (entry.bucket === "groupSavings") {
                totalGroupSavings = totalGroupSavings + entry.amount;
            } else if (entry.bucket === "loanPayment") {
                totalLoanPayments = totalLoanPayments + entry.amount;
            }
        });

        // Expenses of the selected month, newest first
        const recentExpenses = [];

        entries.forEach(function (entry) {
            if (entry.month === month && entry.bucket === "expense") {
                recentExpenses.push({
                    _id: entry.recordId,
                    category: entry.category,
                    description: entry.description,
                    amount: entry.amount,
                    date: entry.date
                });
            }
        });

        recentExpenses.reverse();

        res.status(200).json({

            month: month,
            monthLabel: getMonthLabel(month),

            // Current (selected) month
            currentMonthSalary: monthSummary.totalSalary,
            currentMonthOtherIncome: monthSummary.otherIncome,
            currentMonthIncome: monthSummary.totalIncome,
            currentMonthExpenses: monthSummary.totalExpenses,
            // Current Month Balance = this month's income - this month's expenses only
            currentMonthBalance: monthSummary.monthBalance,
            currentMonthRemaining: monthSummary.monthBalance,
            salaryCredited: monthSummary.totalSalary > 0,
            currentMonthGroupSavings: monthSummary.groupSavingsContributions,
            currentMonthLoanPayments: monthSummary.loanPayments,
            // Money left over from all previous months (carried forward)
            openingBalance: monthSummary.openingBalance,
            carriedForwardBalance: monthSummary.openingBalance,
            closingBalance: monthSummary.closingBalance,
            monthlyCashFlow: {
                moneyIn: monthSummary.totalMoneyIn,
                moneyOut: monthSummary.totalMoneyOut,
                net: monthSummary.netCashFlow,
                moneyLent: monthSummary.moneyLent,
                lentReceived: monthSummary.lentReceived,
                moneyBorrowed: monthSummary.moneyBorrowed,
                borrowedRepaid: monthSummary.borrowedRepaid,
                loanPayments: monthSummary.loanPayments,
                groupSavings: monthSummary.groupSavingsContributions
            },
            categorySummary: monthSummary.categorySummary,
            recentExpenses: recentExpenses.slice(0, 10),

            // Overall (all months)
            availableBalance: availableBalance,
            moneyLentPending: outstanding.lentPending,
            moneyBorrowedPending: outstanding.borrowedPending,
            totalLoanOutstanding: outstanding.loanOutstanding,
            activeLoans: outstanding.activeLoans,
            groupSavingsRemaining: outstanding.groupSavingsRemaining,
            totalGroupSavingsContributions: roundMoney(totalGroupSavings),
            totalLoanPayments: roundMoney(totalLoanPayments),

            // Older field names kept for compatibility
            totalSalary: roundMoney(totalSalary),
            totalOtherIncome: roundMoney(totalOtherIncome),
            totalIncome: roundMoney(totalSalary + totalOtherIncome),
            totalExpenses: roundMoney(totalExpenses),
            totalSavings: roundMoney(totalSavings),
            moneyLent: outstanding.lentPending,
            moneyBorrowed: outstanding.borrowedPending

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting dashboard summary",

            error: error.message

        });

    }

});


module.exports = router;
