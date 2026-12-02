
const mongoose = require("mongoose");

const groupSavingsPaymentSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    groupSavingsId: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    paymentDate: {
        type: Date,
        required: true
    },

    // Scheduled contribution date this payment was made for
    dueDate: {
        type: Date
    },

    description: {
        type: String
    }

}, {
    timestamps: true
});

const GroupSavingsPayment = mongoose.model(
    "GroupSavingsPayment",
    groupSavingsPaymentSchema
);

module.exports = GroupSavingsPayment;
