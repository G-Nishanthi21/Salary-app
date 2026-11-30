
const express = require("express");
const Loan = require("../models/Loan");
const Notification = require("../models/Notification");
const auth = require("../middlewaree/auth");
const { processLoanRemindersForLoan } = require("../services/loanReminderService");

const router = express.Router();

// ADD LOAN API

router.post("/add", auth, async function (req, res) {

    try {

        const personName = req.body.personName;
        const amount = req.body.amount;
        const loanType = req.body.loanType;
        const date = req.body.date;
        const dueDate = req.body.dueDate;
        const description = req.body.description;

        if (!personName || !amount || !loanType || !date) {

            return res.status(400).json({
                message: "All required fields must be filled"
            });

        }

        if (loanType !== "Lent" && loanType !== "Borrowed") {

            return res.status(400).json({
                message: "Invalid loan type"
            });

        }

        const loan = new Loan({

            userId: req.userId,
            personName: personName,
            amount: amount,
            loanType: loanType,
            date: date,
            dueDate: dueDate,
            description: description

        });

        await loan.save();

        try {
            await processLoanRemindersForLoan(loan);
        } catch (reminderErr) {
            console.error("Loan reminder check error on add:", reminderErr.message);
        }

        res.status(201).json({
            message: "Loan added successfully",
            loan: loan
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET ALL LOANS API

router.get("/all", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId
        });

        res.status(200).json({
            message: "Loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET LENT LOANS API

router.get("/lent", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId,
            loanType: "Lent"
        });

        res.status(200).json({
            message: "Lent loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET BORROWED LOANS API

router.get("/borrowed", auth, async function (req, res) {

    try {

        const loans = await Loan.find({
            userId: req.userId,
            loanType: "Borrowed"
        });

        res.status(200).json({
            message: "Borrowed loan details fetched successfully",
            loans: loans
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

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

        if (req.body.personName !== undefined) {
            loan.personName = req.body.personName;
        }

        if (req.body.amount !== undefined) {
            loan.amount = req.body.amount;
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
            loan.dueDate = req.body.dueDate;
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

        await loan.save();

        if (loan.status !== "Completed") {
            try {
                await processLoanRemindersForLoan(loan);
            } catch (reminderErr) {
                console.error("Loan reminder check error on update:", reminderErr.message);
            }
        }

        res.status(200).json({
            message: "Loan updated successfully",
            loan: loan
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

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

        await Notification.deleteMany({ loanId: loan._id });

        res.status(200).json({
            message: "Loan deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// REPAYMENT HELPERS

function isValidRepayment(loan, amount, date) {

    if (!amount || Number(amount) <= 0 || !date) {
        return "Enter a valid repayment amount and date";
    }

    const paymentDate = new Date(date);

    if (isNaN(paymentDate.getTime())) {
        return "Invalid repayment date";
    }

    const loanDay = new Date(loan.date).toISOString().substring(0, 10);

    if (paymentDate.toISOString().substring(0, 10) < loanDay) {
        return "Repayment date cannot be before loan date";
    }

    return null;
}

function recalculateLoan(loan) {

    let totalPaid = 0;

    loan.paymentHistory.forEach(function (payment) {
        totalPaid = totalPaid + Number(payment.amount);
    });

    loan.paidAmount = totalPaid;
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

        const remaining = Number(loan.amount) - Number(loan.paidAmount || 0);

        if (amount > remaining) {
            return res.status(400).json({
                message: "Repayment cannot be more than the remaining amount"
            });
        }

        loan.paymentHistory.push({ amount: amount, date: req.body.date });
        recalculateLoan(loan);

        await loan.save();

        res.status(200).json({
            message: "Repayment added successfully",
            loan: loan
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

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

        if (otherPayments + amount > Number(loan.amount)) {
            return res.status(400).json({
                message: "Total repayments cannot be more than the loan amount"
            });
        }

        payment.amount = amount;
        payment.date = req.body.date;
        recalculateLoan(loan);

        await loan.save();

        res.status(200).json({
            message: "Repayment updated successfully",
            loan: loan
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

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

        payment.deleteOne();
        recalculateLoan(loan);

        await loan.save();

        res.status(200).json({
            message: "Repayment deleted successfully",
            loan: loan
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

module.exports = router;
