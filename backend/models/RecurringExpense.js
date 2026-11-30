
const mongoose = require("mongoose");

const recurringExpenseSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    paymentName: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    category: {
        type: String,
        required: true
    },

    frequency: {
        type: String,
        required: true,
        enum: ["Weekly", "Monthly"]
    },

    startDate: {
        type: Date,
        required: true
    },

    nextPaymentDate: {
        type: Date,
        required: true
    },

    description: {
        type: String
    },

    status: {
        type: String,
        default: "Active",
        enum: ["Active", "Paused"]
    }

}, {
    timestamps: true
});

const RecurringExpense = mongoose.model(
    "RecurringExpense",
    recurringExpenseSchema
);

module.exports = RecurringExpense;
