const express = require("express");
const mongoose = require("mongoose");
const FormalLoan = require("../models/FormalLoan");
const Notification = require("../models/Notification");
const auth = require("../middlewaree/auth");
const { afterFinanceChange } = require("../services/financeService");
const { processFormalLoanReminders } = require("../services/loanReminderService");
const {
    normalizeDateInput,
    validatePaymentDate,
    getKolkataDateString,
    addPeriods,
    getDayOfMonth,
    roundMoney
} = require("../services/dateHelpers");

const router = express.Router();

// Loan Management: formal loans paid in weekly or monthly installments.
// The total loan amount is treated as the total repayable amount.

function sendServerError(res, error) {

    if (error instanceof mongoose.Error.VersionError) {
        return res.status(409).json({
            message: "This loan was just updated. Please refresh and try again."
        });
    }

    return res.status(500).json({
        message: "Server error",
        error: error.message
    });
}

// Re-calculates paid amount, remaining balance, next due date and status.
// Everything is calculated from the payment list, so editing or deleting
// a payment can never create duplicates or wrong totals.
function recalculateFormalLoan(loan) {

    const installment = Number(loan.installmentAmount);
    const anchorDay = getDayOfMonth(loan.firstDueDate);

    const orderedPayments = [];

    loan.payments.forEach(function (payment) {
        orderedPayments.push(payment);
    });

    orderedPayments.sort(function (a, b) {

        const dateA = new Date(a.paymentDate).getTime();
        const dateB = new Date(b.paymentDate).getTime();

        if (dateA !== dateB) {
            return dateA - dateB;
        }

        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    });

    let runningPaid = Number(loan.openingPaidAmount || 0);

    orderedPayments.forEach(function (payment) {

        // Installment number this payment goes toward (0 = first installment)
        const installmentIndex = Math.floor((runningPaid + 0.001) / installment);

        payment.installmentDueDate = addPeriods(
            loan.firstDueDate,
            installmentIndex,
            loan.frequency,
            anchorDay
        );

        runningPaid = runningPaid + Number(payment.amount);
    });

    loan.paidAmount = roundMoney(runningPaid);

    let remaining = roundMoney(Number(loan.totalAmount) - runningPaid);

    if (remaining < 0) {
        remaining = 0;
    }

    loan.remainingBalance = remaining;

    if (remaining <= 0) {

        loan.status = "Completed";
        loan.nextDueDate = null;

    } else {

        // Number of installments fully paid. A partial payment keeps the
        // same due date until the full installment has been paid.
        const fullyPaidInstallments = Math.floor((runningPaid + 0.001) / installment);

        loan.status = "Active";
        loan.nextDueDate = addPeriods(
            loan.firstDueDate,
            fullyPaidInstallments,
            loan.frequency,
            anchorDay
        );
    }
}

function validateLoanFields(data) {

    if (
        !data.loanName ||
        !data.loanType ||
        !data.lenderName ||
        !data.totalAmount ||
        !data.installmentAmount ||
        !data.frequency ||
        !data.startDate ||
        !data.firstDueDate
    ) {
        return "Please fill all required fields";
    }

    if (FormalLoan.LOAN_TYPES.indexOf(data.loanType) === -1) {
        return "Invalid loan type";
    }

    if (data.frequency !== "Weekly" && data.frequency !== "Monthly") {
        return "Payment frequency must be Weekly or Monthly";
    }

    const total = Number(data.totalAmount);
    const installment = Number(data.installmentAmount);
    const openingPaid = Number(data.openingPaidAmount || 0);

    if (!Number.isFinite(total) || total <= 0) {
        return "Enter a valid total loan amount";
    }

    if (!Number.isFinite(installment) || installment <= 0) {
        return "Enter a valid installment amount";
    }

    if (installment > total) {
        return "Installment amount cannot be more than the total loan amount";
    }

    if (!Number.isFinite(openingPaid) || openingPaid < 0) {
        return "Enter a valid amount already paid";
    }

    if (openingPaid >= total) {
        return "Amount already paid must be less than the total loan amount";
    }

    const startDay = normalizeDateInput(data.startDate);
    const firstDueDay = normalizeDateInput(data.firstDueDate);

    if (!startDay) {
        return "Please select a valid loan start date";
    }

    if (!firstDueDay) {
        return "Please select a valid first payment due date";
    }

    if (firstDueDay < startDay) {
        return "First payment due date cannot be before the loan start date";
    }

    return null;
}

async function findUserFormalLoan(req, res) {

    const loan = await FormalLoan.findOne({
        _id: req.params.id,
        userId: req.userId
    });

    if (!loan) {
        res.status(404).json({ message: "Loan not found" });
        return null;
    }

    return loan;
}

async function refreshReminders(loan) {

    try {
        await processFormalLoanReminders(loan);
    } catch (error) {
        console.error("Loan installment reminder error:", error.message);
    }
}

// ADD LOAN

router.post("/add", auth, async function (req, res) {

    try {

        const data = {
            loanName: typeof req.body.loanName === "string" ? req.body.loanName.trim() : "",
            loanType: req.body.loanType,
            lenderName: typeof req.body.lenderName === "string" ? req.body.lenderName.trim() : "",
            totalAmount: req.body.totalAmount,
            installmentAmount: req.body.installmentAmount,
            frequency: req.body.frequency,
            startDate: req.body.startDate,
            firstDueDate: req.body.firstDueDate,
            openingPaidAmount: req.body.openingPaidAmount || 0,
            description: req.body.description || ""
        };

        const validationError = validateLoanFields(data);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const loan = new FormalLoan({
            userId: req.userId,
            loanName: data.loanName,
            loanType: data.loanType,
            lenderName: data.lenderName,
            totalAmount: Number(data.totalAmount),
            installmentAmount: Number(data.installmentAmount),
            frequency: data.frequency,
            startDate: normalizeDateInput(data.startDate),
            firstDueDate: normalizeDateInput(data.firstDueDate),
            openingPaidAmount: Number(data.openingPaidAmount),
            description: data.description,
            payments: []
        });

        recalculateFormalLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        res.status(201).json({
            message: "Loan added successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// GET ALL LOANS

router.get("/all", auth, async function (req, res) {

    try {

        const loans = await FormalLoan.find({
            userId: req.userId
        }).sort({ status: 1, nextDueDate: 1, createdAt: -1 });

        res.status(200).json({
            message: "Loans fetched successfully",
            loans: loans
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// UPDATE LOAN DETAILS

router.put("/update/:id", auth, async function (req, res) {

    try {

        const loan = await findUserFormalLoan(req, res);
        if (!loan) return;

        const data = {
            loanName: req.body.loanName !== undefined ? String(req.body.loanName).trim() : loan.loanName,
            loanType: req.body.loanType !== undefined ? req.body.loanType : loan.loanType,
            lenderName: req.body.lenderName !== undefined ? String(req.body.lenderName).trim() : loan.lenderName,
            totalAmount: req.body.totalAmount !== undefined ? req.body.totalAmount : loan.totalAmount,
            installmentAmount: req.body.installmentAmount !== undefined ? req.body.installmentAmount : loan.installmentAmount,
            frequency: req.body.frequency !== undefined ? req.body.frequency : loan.frequency,
            startDate: req.body.startDate !== undefined ? req.body.startDate : getKolkataDateString(loan.startDate),
            firstDueDate: req.body.firstDueDate !== undefined ? req.body.firstDueDate : getKolkataDateString(loan.firstDueDate),
            openingPaidAmount: req.body.openingPaidAmount !== undefined ? req.body.openingPaidAmount : loan.openingPaidAmount
        };

        const validationError = validateLoanFields(data);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        let recordedPayments = 0;

        loan.payments.forEach(function (payment) {
            recordedPayments = recordedPayments + Number(payment.amount);
        });

        if (roundMoney(recordedPayments + Number(data.openingPaidAmount || 0)) > Number(data.totalAmount)) {
            return res.status(400).json({
                message: "Total loan amount cannot be less than the amount already paid"
            });
        }

        loan.loanName = data.loanName;
        loan.loanType = data.loanType;
        loan.lenderName = data.lenderName;
        loan.totalAmount = Number(data.totalAmount);
        loan.installmentAmount = Number(data.installmentAmount);
        loan.frequency = data.frequency;
        loan.startDate = normalizeDateInput(data.startDate);
        loan.firstDueDate = normalizeDateInput(data.firstDueDate);
        loan.openingPaidAmount = Number(data.openingPaidAmount || 0);

        if (req.body.description !== undefined) {
            loan.description = req.body.description;
        }

        recalculateFormalLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        res.status(200).json({
            message: "Loan updated successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// DELETE LOAN

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const loan = await FormalLoan.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!loan) {
            return res.status(404).json({ message: "Loan not found" });
        }

        await Notification.deleteMany({
            userId: req.userId,
            sourceType: "Loan",
            sourceId: String(loan._id)
        });

        const dates = [];

        loan.payments.forEach(function (payment) {
            dates.push(payment.paymentDate);
        });

        afterFinanceChange(req.userId, dates);

        res.status(200).json({
            message: "Loan deleted successfully"
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// PAYMENT VALIDATION

function validatePayment(loan, amount, paymentDate, excludePaymentId) {

    if (!Number.isFinite(amount) || amount <= 0) {
        return { error: "Enter a valid payment amount" };
    }

    const checked = validatePaymentDate(paymentDate);

    if (checked.error) {
        return { error: checked.error };
    }

    if (checked.dateString < getKolkataDateString(loan.startDate)) {
        return { error: "Payment date cannot be before the loan start date" };
    }

    let otherPaid = Number(loan.openingPaidAmount || 0);
    let duplicate = false;

    loan.payments.forEach(function (payment) {

        if (excludePaymentId && String(payment._id) === String(excludePaymentId)) {
            return;
        }

        otherPaid = otherPaid + Number(payment.amount);

        if (
            getKolkataDateString(payment.paymentDate) === checked.dateString &&
            roundMoney(payment.amount) === roundMoney(amount)
        ) {
            duplicate = true;
        }
    });

    if (duplicate) {
        return { error: "A payment of ₹" + roundMoney(amount) + " on this date is already recorded" };
    }

    const remaining = roundMoney(Number(loan.totalAmount) - otherPaid);

    if (amount > remaining) {
        return { error: "Payment cannot be more than the remaining balance (₹" + remaining + ")" };
    }

    return { dateString: checked.dateString };
}

// ADD INSTALLMENT PAYMENT (full or partial)

router.post("/payment/:id", auth, async function (req, res) {

    try {

        const loan = await findUserFormalLoan(req, res);
        if (!loan) return;

        if (loan.status === "Completed") {
            return res.status(400).json({ message: "This loan is already completed" });
        }

        const amount = Number(req.body.amount);
        const result = validatePayment(loan, amount, req.body.paymentDate, null);

        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        loan.payments.push({
            amount: amount,
            paymentDate: result.dateString,
            description: req.body.description || ""
        });

        recalculateFormalLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [result.dateString]);

        res.status(200).json({
            message: loan.status === "Completed"
                ? "Payment recorded. Loan is now completed!"
                : "Payment recorded successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// EDIT INSTALLMENT PAYMENT (amount, actual payment date, description)

router.put("/payment/:id/:paymentId", auth, async function (req, res) {

    try {

        const loan = await findUserFormalLoan(req, res);
        if (!loan) return;

        const payment = loan.payments.id(req.params.paymentId);

        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }

        const amount = req.body.amount !== undefined ? Number(req.body.amount) : Number(payment.amount);
        const paymentDate = req.body.paymentDate !== undefined ? req.body.paymentDate : getKolkataDateString(payment.paymentDate);

        const result = validatePayment(loan, amount, paymentDate, payment._id);

        if (result.error) {
            return res.status(400).json({ message: result.error });
        }

        const oldDate = payment.paymentDate;

        payment.amount = amount;
        payment.paymentDate = result.dateString;

        if (req.body.description !== undefined) {
            payment.description = req.body.description;
        }

        recalculateFormalLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [oldDate, result.dateString]);

        res.status(200).json({
            message: "Payment updated successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// DELETE INSTALLMENT PAYMENT

router.delete("/payment/:id/:paymentId", auth, async function (req, res) {

    try {

        const loan = await findUserFormalLoan(req, res);
        if (!loan) return;

        const payment = loan.payments.id(req.params.paymentId);

        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }

        const oldDate = payment.paymentDate;

        payment.deleteOne();

        recalculateFormalLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [oldDate]);

        res.status(200).json({
            message: "Payment deleted successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

module.exports = router;
