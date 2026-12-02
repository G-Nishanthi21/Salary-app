
const mongoose = require("mongoose");

const loanSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    personName: {
        type: String,
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    loanType: {
        type: String,
        required: true,
        enum: ["Lent", "Borrowed"]
    },

    date: {
        type: Date,
        required: true
    },

    dueDate: {
        type: Date
    },

    description: {
        type: String
    },

    status: {
        type: String,
        default: "Pending"
    },
    paidAmount: {
        type: Number,
        default: 0
    },
    paymentHistory: [{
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
    }]

}, {
    timestamps: true,
    optimisticConcurrency: true
});

const Loan = mongoose.model("Loan", loanSchema);

module.exports = Loan;
