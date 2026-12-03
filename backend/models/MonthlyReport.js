const mongoose = require("mongoose");

// Closed monthly financial report (one per user per month)

const monthlyReportSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    // "YYYY-MM"
    month: {
        type: String,
        required: true
    },

    monthLabel: {
        type: String
    },

    openingBalance: { type: Number, default: 0 },
    totalSalary: { type: Number, default: 0 },
    otherIncome: { type: Number, default: 0 },
    totalIncome: { type: Number, default: 0 },
    totalExpenses: { type: Number, default: 0 },
    // Income of this month - expenses of this month (no carried-over money)
    monthBalance: { type: Number, default: 0 },
    moneyLent: { type: Number, default: 0 },
    lentReceived: { type: Number, default: 0 },
    moneyBorrowed: { type: Number, default: 0 },
    borrowedRepaid: { type: Number, default: 0 },
    loanPayments: { type: Number, default: 0 },
    groupSavingsContributions: { type: Number, default: 0 },
    otherSavings: { type: Number, default: 0 },
    totalMoneyIn: { type: Number, default: 0 },
    totalMoneyOut: { type: Number, default: 0 },
    netCashFlow: { type: Number, default: 0 },
    closingBalance: { type: Number, default: 0 },

    categorySummary: [{
        _id: false,
        category: String,
        amount: Number,
        count: Number
    }],

    // "type" must be written as { type: String } here, otherwise
    // Mongoose reads it as the type of the whole array item
    transactions: [{
        _id: false,
        date: String,
        type: { type: String },
        category: String,
        title: String,
        description: String,
        amount: Number,
        direction: String
    }],

    status: {
        type: String,
        default: "Closed"
    },

    closedAt: {
        type: Date
    },

    lastCalculatedAt: {
        type: Date
    }

}, {
    timestamps: true
});

// One report per user per month - prevents duplicate closings
monthlyReportSchema.index({ userId: 1, month: 1 }, { unique: true });

const MonthlyReport = mongoose.model("MonthlyReport", monthlyReportSchema);

module.exports = MonthlyReport;
