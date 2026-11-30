
const mongoose = require("mongoose");

const otherIncomeSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    title: {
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

    date: {
        type: Date,
        required: true
    },

    description: {
        type: String
    }

}, {
    timestamps: true
});

const OtherIncome = mongoose.model("OtherIncome", otherIncomeSchema);

module.exports = OtherIncome;
