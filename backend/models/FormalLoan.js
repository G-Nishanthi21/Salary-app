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

    // Loan duration entered by the user, for example 24 Months or 2 Years.
    // Older loans may not have these fields - they are optional.
    durationValue: {
        type: Number,
        default: null
    },

    durationUnit: {
        type: String,
        enum: ["Weeks", "Months", "Years", null],
        default: null
    },

    // Calculated schedule details
    totalInstallments: {
        type: Number,
        default: 0
    },

    paidInstallments: {
        type: Number,
        default: 0
    },

    remainingInstallments: {
        type: Number,
        default: 0
    },

    expectedCompletionDate: {
        type: Date,
        default: null
    },

    // Date of the payment that finished the loan
    completedDate: {
        type: Date,
        default: null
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
