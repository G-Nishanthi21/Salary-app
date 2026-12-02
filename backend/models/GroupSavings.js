
const mongoose = require("mongoose");

const groupSavingsSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    groupName: {
        type: String,
        required: true
    },

    totalAmount: {
        type: Number,
        required: true
    },

    paymentAmount: {
        type: Number,
        required: true
    },

    frequency: {
        type: String,
        required: true,
        enum: ["Weekly", "Monthly"]
    },

    totalPayments: {
        type: Number,
        required: true
    },

    paidPayments: {
        type: Number,
        default: 0
    },

    remainingPayments: {
        type: Number,
        required: true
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
        enum: ["Active", "Completed"]
    }

}, {
    timestamps: true,
    optimisticConcurrency: true
});

const GroupSavings = mongoose.model(
    "GroupSavings",
    groupSavingsSchema
);

module.exports = GroupSavings;
