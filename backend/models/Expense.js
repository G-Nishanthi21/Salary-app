
const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema({

    userId: {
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

    description: {
        type: String
    },

    date: {
        type: Date,
        required: true
    }

}, {
    timestamps: true
});

const Expense = mongoose.model("Expense", expenseSchema);

module.exports = Expense;
