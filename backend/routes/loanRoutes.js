const express = require("express");
const mongoose = require("mongoose");
const Loan = require("../models/Loan");
const Notification = require("../models/Notification");
const auth = require("../middlewaree/auth");
const { processLoanRemindersForLoan } = require("../services/loanReminderService");
const { afterFinanceChange } = require("../services/financeService");
const {
    normalizeDateInput,
    validatePaymentDate,
    getKolkataDateString,
    roundMoney
} = require("../services/dateHelpers");

const router = express.Router();

// Money Lent and Money Borrowed between people.
// (Formal bank loans are handled in formalLoanRoutes.js)

function sendServerError(res, error) {

    if (error instanceof mongoose.Error.VersionError) {
        return res.status(409).json({
            message: "This record was just updated. Please refresh and try again."
        });
    }

    return res.status(500).json({
        message: "Server error",
        error: error.message
    });
}

async function refreshReminders(loan) {

    if (loan.status === "Completed") {
        return;
    }

    try {
        await processLoanRemindersForLoan(loan);
    } catch (reminderErr) {
        console.error("Loan reminder check error:", reminderErr.message);
    }
}

// ADD LOAN API

router.post("/add", auth, async function (req, res) {

    try {

        const personName = typeof req.body.personName === "string" ? req.body.personName.trim() : "";
        const amount = Number(req.body.amount);
        const loanType = req.body.loanType;
        const date = req.body.date;
        const dueDate = req.body.dueDate;
        const description = req.body.description;

        if (!personName || !req.body.amount || !loanType || !date) {

            return res.status(400).json({
                message: "All required fields must be filled"
            });

        }

        if (loanType !== "Lent" && loanType !== "Borrowed") {

            return res.status(400).json({
                message: "Invalid loan type"
            });

        }

        if (!Number.isFinite(amount) || amount <= 0) {

            return res.status(400).json({
                message: "Enter a valid amount"
            });

        }

        const loanDay = normalizeDateInput(date);

        if (!loanDay) {

            return res.status(400).json({
                message: "Please select a valid date"
            });

        }

        if (dueDate) {

            const dueDay = normalizeDateInput(dueDate);

            if (!dueDay) {

                return res.status(400).json({
                    message: "Please select a valid due date"
                });

            }

            if (dueDay < loanDay) {

                return res.status(400).json({
                    message: "Due date cannot be before the " + (loanType === "Lent" ? "lent" : "borrowed") + " date"
                });

            }

        }

        const loan = new Loan({

            userId: req.userId,
            personName: personName,
            amount: amount,
            loanType: loanType,
            date: date,
            dueDate: dueDate || undefined,
            description: description

        });

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [loan.date]);

        res.status(201).json({
            message: "Loan added successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// GET ALL LOANS API

router.get("/all", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId
        }).sort({ date: -1 });

        res.status(200).json({
            message: "Loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// GET LENT LOANS API

router.get("/lent", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId,
            loanType: "Lent"
        }).sort({ date: -1 });

        res.status(200).json({
            message: "Lent loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// GET BORROWED LOANS API

router.get("/borrowed", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId,
            loanType: "Borrowed"
        }).sort({ date: -1 });

        res.status(200).json({
            message: "Borrowed loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// UPDATE LOAN API

router.put("/update/:id", auth, async function (req, res) {

    try {

        const loan = await Loan.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!loan) {

            return res.status(404).json({
                message: "Loan not found"
            });

        }

        const oldDate = loan.date;

        if (req.body.personName !== undefined) {

            if (String(req.body.personName).trim() === "") {
                return res.status(400).json({ message: "Person name is required" });
            }

            loan.personName = String(req.body.personName).trim();
        }

        if (req.body.amount !== undefined) {

            const newAmount = Number(req.body.amount);

            if (!Number.isFinite(newAmount) || newAmount <= 0) {
                return res.status(400).json({ message: "Enter a valid amount" });
            }

            if (newAmount < Number(loan.paidAmount || 0)) {
                return res.status(400).json({
                    message: "Amount cannot be less than the amount already repaid"
                });
            }

            loan.amount = newAmount;
        }

        if (req.body.loanType !== undefined) {

            if (req.body.loanType !== "Lent" && req.body.loanType !== "Borrowed") {

                return res.status(400).json({
                    message: "Invalid loan type"
                });

            }

            loan.loanType = req.body.loanType;

        }

        if (req.body.date !== undefined) {
            loan.date = req.body.date;
        }

        if (req.body.dueDate !== undefined) {
            loan.dueDate = req.body.dueDate || undefined;
        }

        if (req.body.description !== undefined) {
            loan.description = req.body.description;
        }

        if (req.body.status !== undefined) {

            if (req.body.status !== "Pending" && req.body.status !== "Completed") {

                return res.status(400).json({
                    message: "Invalid loan status"
                });

            }

            loan.status = req.body.status;

        }

        if (req.body.amount !== undefined) {
            recalculateLoan(loan);
        }

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [oldDate, loan.date]);

        res.status(200).json({
            message: "Loan updated successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// DELETE LOAN API

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const loan = await Loan.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!loan) {

            return res.status(404).json({
                message: "Loan not found"
            });

        }

        await Notification.deleteMany({ loanId: loan._id, userId: req.userId });
        await Notification.deleteMany({ sourceId: String(loan._id), userId: req.userId });

        const dates = [loan.date];

        (loan.paymentHistory || []).forEach(function (payment) {
            dates.push(payment.date);
        });

        afterFinanceChange(req.userId, dates);

        res.status(200).json({
            message: "Loan deleted successfully"
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// REPAYMENT HELPERS

function isValidRepayment(loan, amount, date) {

    if (!amount || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !date) {
        return "Enter a valid repayment amount and date";
    }

    const checked = validatePaymentDate(date);

    if (checked.error) {
        return checked.error;
    }

    const loanDay = getKolkataDateString(loan.date);

    if (checked.dateString < loanDay) {
        return "Repayment date cannot be before the " + (loan.loanType === "Lent" ? "lent" : "borrowed") + " date";
    }

    return null;
}

function recalculateLoan(loan) {

    let totalPaid = 0;

    loan.paymentHistory.forEach(function (payment) {
        totalPaid = totalPaid + Number(payment.amount);
    });

    loan.paidAmount = roundMoney(totalPaid);
    loan.status = totalPaid >= Number(loan.amount) ? "Completed" : "Pending";
}

async function findUserLoan(req, res) {

    const loan = await Loan.findOne({
        _id: req.params.id,
        userId: req.userId
    });

    if (!loan) {
        res.status(404).json({ message: "Loan not found" });
        return null;
    }

    return loan;
}

// ADD REPAYMENT

router.post("/payment/:id", auth, async function (req, res) {

    try {

        const loan = await findUserLoan(req, res);
        if (!loan) return;

        const amount = Number(req.body.amount);
        const validationError = isValidRepayment(loan, amount, req.body.date);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const remaining = roundMoney(Number(loan.amount) - Number(loan.paidAmount || 0));

        if (remaining <= 0) {
            return res.status(400).json({
                message: "This amount is already fully settled"
            });
        }

        if (amount > remaining) {
            return res.status(400).json({
                message: "Repayment cannot be more than the pending amount (₹" + remaining + ")"
            });
        }

        loan.paymentHistory.push({
            amount: amount,
            date: normalizeDateInput(req.body.date),
            description: req.body.description || ""
        });

        recalculateLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [req.body.date]);

        res.status(200).json({
            message: "Repayment added successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// UPDATE REPAYMENT

router.put("/payment/:id/:paymentId", auth, async function (req, res) {

    try {

        const loan = await findUserLoan(req, res);
        if (!loan) return;

        const payment = loan.paymentHistory.id(req.params.paymentId);

        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }

        const amount = Number(req.body.amount);
        const validationError = isValidRepayment(loan, amount, req.body.date);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const otherPayments = Number(loan.paidAmount || 0) - Number(payment.amount);

        if (roundMoney(otherPayments + amount) > Number(loan.amount)) {
            return res.status(400).json({
                message: "Total repayments cannot be more than the loan amount"
            });
        }

        const oldDate = payment.date;

        payment.amount = amount;
        payment.date = normalizeDateInput(req.body.date);

        if (req.body.description !== undefined) {
            payment.description = req.body.description;
        }

        recalculateLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [oldDate, payment.date]);

        res.status(200).json({
            message: "Repayment updated successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

// DELETE REPAYMENT

router.delete("/payment/:id/:paymentId", auth, async function (req, res) {

    try {

        const loan = await findUserLoan(req, res);
        if (!loan) return;

        const payment = loan.paymentHistory.id(req.params.paymentId);

        if (!payment) {
            return res.status(404).json({ message: "Payment not found" });
        }

        const oldDate = payment.date;

        payment.deleteOne();
        recalculateLoan(loan);

        await loan.save();

        await refreshReminders(loan);

        afterFinanceChange(req.userId, [oldDate]);

        res.status(200).json({
            message: "Repayment deleted successfully",
            loan: loan
        });

    } catch (error) {

        sendServerError(res, error);

    }

});

module.exports = router;
