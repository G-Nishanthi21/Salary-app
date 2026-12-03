const express = require("express");

const MonthlyReport = require("../models/MonthlyReport");
const auth = require("../middlewaree/auth");
const {
    buildLedger,
    summarizeMonth,
    closeFinishedMonths
} = require("../services/financeService");
const {
    getCurrentMonth,
    isValidMonthString
} = require("../services/dateHelpers");

const router = express.Router();

// Calculates the report of a month. Finished months are always
// re-calculated from the latest data and saved as closed reports,
// so past transactions added after closing are included correctly.
async function getMonthReport(userId, month) {

    const currentMonth = getCurrentMonth();

    if (month < currentMonth) {
        await closeFinishedMonths(userId);
    }

    const entries = await buildLedger(userId);
    const summary = summarizeMonth(entries, month);

    let status = "Open";
    let closedAt = null;

    if (month < currentMonth) {

        const stored = await MonthlyReport.findOne({
            userId: String(userId),
            month: month
        }, { closedAt: 1, status: 1 });

        status = "Closed";

        if (stored) {
            closedAt = stored.closedAt;
        }

    } else if (month > currentMonth) {

        status = "Upcoming";

    }

    summary.status = status;
    summary.closedAt = closedAt;

    return summary;
}


// Monthly Report (older summary format - kept for compatibility)

router.get("/monthly", auth, async function (req, res) {

    try {

        const month = req.query.month;

        if (!month) {

            return res.status(400).json({
                message: "Please select a month"
            });

        }

        if (!isValidMonthString(month)) {

            return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM"
            });

        }

        const report = await getMonthReport(req.userId, month);

        res.status(200).json({

            selectedMonth: month,

            totalSalary: report.totalSalary,

            totalOtherIncome: report.otherIncome,

            totalIncome: report.totalIncome,

            totalExpenses: report.totalExpenses,

            totalSavings: report.otherSavings,

            moneyLent: report.moneyLent,

            moneyBorrowed: report.moneyBorrowed,

            availableBalance: report.closingBalance,

            report: report

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting monthly report",

            error: error.message

        });

    }

});


// Full Monthly Report: /api/report/month?month=YYYY-MM

router.get("/month", auth, async function (req, res) {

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

        const report = await getMonthReport(req.userId, month);

        res.status(200).json({
            message: "Monthly report fetched successfully",
            report: report
        });

    } catch (error) {

        res.status(500).json({
            message: "Error getting monthly report",
            error: error.message
        });

    }

});


// List of closed monthly reports (newest first)

router.get("/history", auth, async function (req, res) {

    try {

        await closeFinishedMonths(req.userId);

        const reports = await MonthlyReport.find(
            { userId: String(req.userId) },
            {
                month: 1,
                monthLabel: 1,
                openingBalance: 1,
                totalIncome: 1,
                totalExpenses: 1,
                monthBalance: 1,
                netCashFlow: 1,
                closingBalance: 1,
                status: 1,
                closedAt: 1,
                lastCalculatedAt: 1
            }
        ).sort({ month: -1 });

        res.status(200).json({
            message: "Report history fetched successfully",
            currentMonth: getCurrentMonth(),
            reports: reports
        });

    } catch (error) {

        res.status(500).json({
            message: "Error getting report history",
            error: error.message
        });

    }

});


module.exports = router;
