const express = require("express");

const auth = require("../middlewaree/auth");
const { buildLedger } = require("../services/financeService");
const { isValidMonthString } = require("../services/dateHelpers");

const router = express.Router();

// All transactions come from the shared ledger, so every record
// (including loan repayments, installments and group savings
// contributions) appears exactly once with its actual date.

// Which ledger buckets belong to each filter
const FILTERS = {
    All: null,
    Income: ["salary", "otherIncome"],
    Expense: ["expense"],
    Savings: ["savings", "groupSavings"],
    Lent: ["lent", "lentReceived"],
    Borrowed: ["borrowed", "borrowedRepaid"],
    Loans: ["lent", "lentReceived", "borrowed", "borrowedRepaid", "loanPayment"],
    "Loan Payment": ["loanPayment"],
    "Group Savings": ["groupSavings"]
};

function toTransaction(entry) {
    return {
        id: entry.recordId,
        entryId: entry.id,
        title: entry.title,
        category: entry.category,
        type: entry.type,
        amount: entry.amount,
        date: entry.date,
        month: entry.month,
        description: entry.description,
        direction: entry.direction
    };
}

// Returns ledger entries, newest first, optionally only for one month
async function getTransactions(userId, month) {

    const entries = await buildLedger(userId);
    const transactions = [];

    entries.forEach(function (entry) {
        if (!month || entry.month === month) {
            transactions.push(entry);
        }
    });

    transactions.reverse();

    return transactions;
}

function checkMonth(req, res) {

    const month = req.query.month;

    if (month && month !== "All" && !isValidMonthString(month)) {
        res.status(400).json({ message: "Invalid month format. Use YYYY-MM" });
        return false;
    }

    return true;
}

function getMonthQuery(req) {

    if (!req.query.month || req.query.month === "All") {
        return null;
    }

    return req.query.month;
}

function calculateTotals(list) {

    let moneyIn = 0;
    let moneyOut = 0;

    list.forEach(function (item) {
        if (item.direction === "in") {
            moneyIn = moneyIn + item.amount;
        } else {
            moneyOut = moneyOut + item.amount;
        }
    });

    return { moneyIn: moneyIn, moneyOut: moneyOut };
}


// Get All Transactions (optional ?month=YYYY-MM)

router.get("/all", auth, async function (req, res) {

    try {

        if (!checkMonth(req, res)) {
            return;
        }

        const entries = await getTransactions(req.userId, getMonthQuery(req));
        const transactions = entries.map(toTransaction);

        res.status(200).json({

            totalTransactions: transactions.length,

            totals: calculateTotals(transactions),

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting transactions",

            error: error.message

        });

    }

});

 // Filter Transactions (?type=All|Income|Expense|Savings|Lent|Borrowed|Loans|Loan Payment|Group Savings)

router.get("/filter", auth, async function (req, res) {

    try {

        const filter = req.query.type;

        if (!Object.prototype.hasOwnProperty.call(FILTERS, filter)) {

            return res.status(400).json({
                message: "Invalid transaction filter"
            });

        }

        if (!checkMonth(req, res)) {
            return;
        }

        const buckets = FILTERS[filter];
        const entries = await getTransactions(req.userId, getMonthQuery(req));
        const transactions = [];

        entries.forEach(function (entry) {
            if (buckets === null || buckets.indexOf(entry.bucket) !== -1) {
                transactions.push(toTransaction(entry));
            }
        });

        res.status(200).json({

            filter: filter,

            totalTransactions: transactions.length,

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error filtering transactions",

            error: error.message

        });

    }

});



 // Search Transactions

router.get("/search", auth, async function (req, res) {

    try {

        const search = req.query.search;

        if (!search) {

            return res.status(400).json({
                message: "Please enter a search value"
            });

        }

        if (!checkMonth(req, res)) {
            return;
        }

        const searchText = String(search).toLowerCase();
        const entries = await getTransactions(req.userId, getMonthQuery(req));
        const transactions = [];

        entries.forEach(function (entry) {

            const text = (
                String(entry.title || "") + " " +
                String(entry.category || "") + " " +
                String(entry.type || "") + " " +
                String(entry.description || "")
            ).toLowerCase();

            if (text.includes(searchText)) {
                transactions.push(toTransaction(entry));
            }
        });

        res.status(200).json({

            search: search,

            totalTransactions: transactions.length,

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error searching transactions",

            error: error.message

        });

    }

});


module.exports = router;
