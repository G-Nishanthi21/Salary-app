const mongoose = require("mongoose");

// Formal loans with installment payments (House, Vehicle, Personal, etc.)

const LOAN_TYPES = [
    "House Loan",
    "Vehicle Loan",
    "Personal Loan",
    "Gold Loan",
    "Finance Loan",
    "Education Loan",
    "Other Loan"
];

const installmentPaymentSchema = new mongoose.Schema({

    amount: {
        type: Number,
        required: true
    },

    // Actual date the user paid
    paymentDate: {
        type: Date,
        required: true
    },

    // Scheduled installment date this payment was applied to (calculated)
    installmentDueDate: {
        type: Date
    },

    description: {
        type: String
    }

}, {
    timestamps: true
});

const formalLoanSchema = new mongoose.Schema({

    userId: {
        type: String,
        required: true
    },

    loanName: {
        type: String,
        required: true,
        trim: true
    },

    loanType: {
        type: String,
        required: true,
        enum: LOAN_TYPES
    },

    lenderName: {
        type: String,
        required: true,
        trim: true
    },

    // Total repayable amount
    totalAmount: {
        type: Number,
        required: true
    },

    installmentAmount: {
        type: Number,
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

    firstDueDate: {
        type: Date,
        required: true
    },

    nextDueDate: {
        type: Date,
        default: null
    },

    // Amount already paid before the loan was added to Cresendo.
    // Counts toward the loan balance but not toward cash flow.
    openingPaidAmount: {
        type: Number,
        default: 0
    },

    // Opening paid amount + all recorded payments
    paidAmount: {
        type: Number,
        default: 0
    },

    remainingBalance: {
        type: Number,
        default: 0
    },

    status: {
        type: String,
        default: "Active",
        enum: ["Active", "Completed"]
    },

    description: {
        type: String
    },

    payments: [installmentPaymentSchema]

}, {
    timestamps: true,
    optimisticConcurrency: true
});

const FormalLoan = mongoose.model("FormalLoan", formalLoanSchema);

FormalLoan.LOAN_TYPES = LOAN_TYPES;

module.exports = FormalLoan;
