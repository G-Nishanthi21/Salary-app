
const mongoose = require("mongoose");

const savingsSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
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

const Savings = mongoose.model("Savings", savingsSchema);

module.exports = Savings;
