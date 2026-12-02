const express = require("express");
const mongoose = require("mongoose");
const GroupSavings = require("../models/GroupSavings");
const GroupSavingsPayment = require("../models/GroupSavingsPayment");
const Notification = require("../models/Notification");

const auth = require("../middlewaree/auth");
const { afterFinanceChange } = require("../services/financeService");
const { processGroupSavingsReminders } = require("../services/loanReminderService");
const {
    normalizeDateInput,
    validatePaymentDate,
    addPeriods,
    getDayOfMonth
} = require("../services/dateHelpers");

const router = express.Router();

function sendServerError(res, message, error) {

    if (error instanceof mongoose.Error.VersionError) {
        return res.status(409).json({
            message: "This savings group was just updated. Please refresh and try again."
        });
    }

    return res.status(500).json({
        message: message,
        error: error.message
    });
}

async function refreshReminders(group) {

    try {
        await processGroupSavingsReminders(group);
    } catch (error) {
        console.error("Group savings reminder error:", error.message);
    }
}


// Add Group Savings

router.post("/add", auth, async function (req, res) {

    try {

        const {
            groupName,
            totalAmount,
            paymentAmount,
            frequency,
            totalPayments,
            startDate,
            nextPaymentDate,
            description
        } = req.body;

        if (!groupName || !totalAmount || !paymentAmount || !frequency || !totalPayments || !startDate || !nextPaymentDate) {

            return res.status(400).json({
                message: "Please fill all required fields"
            });

        }

        if (frequency !== "Weekly" && frequency !== "Monthly") {

            return res.status(400).json({
                message: "Invalid payment frequency"
            });

        }

        if (totalAmount <= 0 || paymentAmount <= 0 || totalPayments <= 0) {

            return res.status(400).json({
                message: "Amount and total payments must be greater than zero"
            });

        }

        if (!normalizeDateInput(startDate) || !normalizeDateInput(nextPaymentDate)) {

            return res.status(400).json({
                message: "Please select a valid date"
            });

        }

        const groupSavings = new GroupSavings({

            userId: req.userId,
            groupName: String(groupName).trim(),
            totalAmount: totalAmount,
            paymentAmount: paymentAmount,
            frequency: frequency,
            totalPayments: totalPayments,
            paidPayments: 0,
            remainingPayments: totalPayments,
            startDate: startDate,
            nextPaymentDate: nextPaymentDate,
            description: description

        });

        await groupSavings.save();

        await refreshReminders(groupSavings);

        res.status(201).json({
            message: "Group savings added successfully",
            groupSavings: groupSavings
        });

    } catch (error) {

        sendServerError(res, "Error adding group savings", error);

    }

});


// Get All Group Savings (each group also includes its payment history)

router.get("/all", auth, async function (req, res) {

    try {

        const groupSavings = await GroupSavings.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        const payments = await GroupSavingsPayment.find({
            userId: req.userId
        }).sort({ paymentDate: -1, createdAt: -1 });

        const paymentsByGroup = {};

        payments.forEach(function (payment) {

            const key = String(payment.groupSavingsId);

            if (!paymentsByGroup[key]) {
                paymentsByGroup[key] = [];
            }

            paymentsByGroup[key].push(payment);
        });

        const result = groupSavings.map(function (group) {

            const groupObject = group.toObject();

            groupObject.payments = paymentsByGroup[String(group._id)] || [];

            return groupObject;
        });

        res.status(200).json({
            groupSavings: result
        });

    } catch (error) {

        sendServerError(res, "Error getting group savings", error);

    }

});

 // Add Group Savings Payment (Mark as Paid with the actual payment date)

router.post("/payment/add", auth, async function (req, res) {

    try {

        const {
            groupSavingsId,
            paymentDate,
            description
        } = req.body;

        const amount = Number(req.body.amount);

        if (!groupSavingsId || !req.body.amount || !paymentDate) {

            return res.status(400).json({
                message: "Please fill all required fields"
            });

        }

        if (!Number.isFinite(amount) || amount <= 0) {

            return res.status(400).json({
                message: "Amount must be greater than zero"
            });

        }

        const checkedDate = validatePaymentDate(paymentDate);

        if (checkedDate.error) {

            return res.status(400).json({
                message: checkedDate.error
            });

        }

        if (!mongoose.Types.ObjectId.isValid(groupSavingsId)) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        const groupSavings = await GroupSavings.findOne({
            _id: groupSavingsId,
            userId: req.userId
        });

        if (!groupSavings) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        if (groupSavings.status === "Completed") {

            return res.status(400).json({
                message: "This group savings is already completed"
            });

        }

        if (amount !== Number(groupSavings.paymentAmount)) {

            return res.status(400).json({
                message: "Please enter the correct payment amount"
            });

        }

        if (groupSavings.remainingPayments <= 0) {

            return res.status(400).json({
                message: "All payments are already completed"
            });

        }

        // The scheduled contribution this payment is for
        const scheduledDate = groupSavings.nextPaymentDate;

        const duplicate = await GroupSavingsPayment.findOne({
            userId: req.userId,
            groupSavingsId: String(groupSavings._id),
            dueDate: scheduledDate
        });

        if (duplicate) {

            return res.status(400).json({
                message: "This contribution is already marked as paid"
            });

        }

        // Update the group first. optimisticConcurrency makes a second
        // request at the same moment fail instead of counting twice.
        groupSavings.paidPayments = groupSavings.paidPayments + 1;

        groupSavings.remainingPayments = groupSavings.totalPayments - groupSavings.paidPayments;

        if (groupSavings.remainingPayments <= 0) {

            groupSavings.remainingPayments = 0;
            groupSavings.status = "Completed";

        } else {

            groupSavings.nextPaymentDate = addPeriods(
                scheduledDate,
                1,
                groupSavings.frequency,
                getDayOfMonth(groupSavings.startDate)
            );

        }

        await groupSavings.save();

        const payment = new GroupSavingsPayment({

            userId: req.userId,
            groupSavingsId: String(groupSavings._id),
            amount: amount,
            paymentDate: checkedDate.dateString,
            dueDate: scheduledDate,
            description: description

        });

        await payment.save();

        await refreshReminders(groupSavings);

        afterFinanceChange(req.userId, [checkedDate.dateString]);

        res.status(201).json({

            message: "Group savings payment added successfully",

            payment: payment,

            paidPayments: groupSavings.paidPayments,

            remainingPayments: groupSavings.remainingPayments,

            nextPaymentDate: groupSavings.nextPaymentDate,

            status: groupSavings.status

        });

    } catch (error) {

        sendServerError(res, "Error adding payment", error);

    }

});


// Edit the actual payment date of an existing payment.
// Only the date (and description) change, so the paid count and
// total paid amount stay exactly the same.

router.put("/payment/edit/:paymentId", auth, async function (req, res) {

    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.paymentId)) {

            return res.status(404).json({
                message: "Payment not found"
            });

        }

        const payment = await GroupSavingsPayment.findOne({
            _id: req.params.paymentId,
            userId: req.userId
        });

        if (!payment) {

            return res.status(404).json({
                message: "Payment not found"
            });

        }

        const checkedDate = validatePaymentDate(req.body.paymentDate);

        if (checkedDate.error) {

            return res.status(400).json({
                message: checkedDate.error
            });

        }

        const oldDate = payment.paymentDate;

        payment.paymentDate = checkedDate.dateString;

        if (req.body.description !== undefined) {
            payment.description = req.body.description;
        }

        await payment.save();

        afterFinanceChange(req.userId, [oldDate, checkedDate.dateString]);

        res.status(200).json({
            message: "Payment date updated successfully",
            payment: payment
        });

    } catch (error) {

        sendServerError(res, "Error updating payment", error);

    }

});


// Get Group Savings Payment History

router.get("/payment/:groupSavingsId", auth, async function (req, res) {

    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.groupSavingsId)) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        const groupSavings = await GroupSavings.findOne({
            _id: req.params.groupSavingsId,
            userId: req.userId
        });

        if (!groupSavings) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        const payments = await GroupSavingsPayment.find({

            groupSavingsId: req.params.groupSavingsId,
            userId: req.userId

        }).sort({ paymentDate: -1 });

        res.status(200).json({

            message: "Payment history fetched successfully",

            groupName: groupSavings.groupName,

            totalAmount: groupSavings.totalAmount,

            paymentAmount: groupSavings.paymentAmount,

            totalPayments: groupSavings.totalPayments,

            paidPayments: groupSavings.paidPayments,

            remainingPayments: groupSavings.remainingPayments,

            payments: payments

        });

    } catch (error) {

        sendServerError(res, "Error getting payment history", error);

    }

});


 // Update Group Savings

router.put("/update/:id", auth, async function (req, res) {

    try {

        const groupSavings = await GroupSavings.findOne({

            _id: req.params.id,
            userId: req.userId

        });

        if (!groupSavings) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        if (req.body.groupName) {
            groupSavings.groupName = req.body.groupName;
        }

        if (req.body.totalAmount !== undefined) {

            if (req.body.totalAmount <= 0) {

                return res.status(400).json({
                    message: "Total amount must be greater than zero"
                });

            }

            groupSavings.totalAmount = req.body.totalAmount;

        }

        if (req.body.paymentAmount !== undefined) {

            if (req.body.paymentAmount <= 0) {

                return res.status(400).json({
                    message: "Payment amount must be greater than zero"
                });

            }

            groupSavings.paymentAmount = req.body.paymentAmount;

        }

        if (req.body.frequency) {

            if (req.body.frequency !== "Weekly" && req.body.frequency !== "Monthly") {

                return res.status(400).json({
                    message: "Invalid payment frequency"
                });

            }

            groupSavings.frequency = req.body.frequency;

        }

        if (req.body.totalPayments !== undefined) {

            if (req.body.totalPayments <= 0 || req.body.totalPayments < groupSavings.paidPayments) {

                return res.status(400).json({
                    message: "Invalid total payments"
                });

            }

            groupSavings.totalPayments = req.body.totalPayments;

            groupSavings.remainingPayments =
                groupSavings.totalPayments - groupSavings.paidPayments;

        }

        if (req.body.startDate) {
            groupSavings.startDate = req.body.startDate;
        }

        if (req.body.nextPaymentDate) {
            groupSavings.nextPaymentDate = req.body.nextPaymentDate;
        }

        if (req.body.description !== undefined) {
            groupSavings.description = req.body.description;
        }

        if (groupSavings.remainingPayments === 0) {

            groupSavings.status = "Completed";

        } else {

            groupSavings.status = "Active";

        }

        await groupSavings.save();

        await refreshReminders(groupSavings);

        res.status(200).json({

            message: "Group savings updated successfully",

            groupSavings: groupSavings

        });

    } catch (error) {

        sendServerError(res, "Error updating group savings", error);

    }

});


// Delete Group Savings

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const groupSavings = await GroupSavings.findOneAndDelete({

            _id: req.params.id,
            userId: req.userId

        });

        if (!groupSavings) {

            return res.status(404).json({
                message: "Group savings not found"
            });

        }

        const payments = await GroupSavingsPayment.find({
            groupSavingsId: req.params.id,
            userId: req.userId
        });

        await GroupSavingsPayment.deleteMany({

            groupSavingsId: req.params.id,
            userId: req.userId

        });

        await Notification.deleteMany({
            userId: req.userId,
            sourceType: "GroupSavings",
            sourceId: String(groupSavings._id)
        });

        const dates = payments.map(function (payment) {
            return payment.paymentDate;
        });

        afterFinanceChange(req.userId, dates);

        res.status(200).json({

            message: "Group savings and payment history deleted successfully"

        });

    } catch (error) {

        sendServerError(res, "Error deleting group savings", error);

    }

});


 // Group Savings Dashboard Summary

router.get("/summary", auth, async function (req, res) {

    try {

        const groupSavings = await GroupSavings.find({
            userId: req.userId
        });

        let totalChits = 0;
        let activeChits = 0;
        let completedChits = 0;
        let totalPaidAmount = 0;
        let remainingAmount = 0;

        groupSavings.forEach(function (group) {

            totalChits = totalChits + 1;

            if (group.status === "Active") {

                activeChits = activeChits + 1;

            }

            if (group.status === "Completed") {

                completedChits = completedChits + 1;

            }

            totalPaidAmount = totalPaidAmount +
                (group.paidPayments * group.paymentAmount);

            remainingAmount = remainingAmount +
                (group.remainingPayments * group.paymentAmount);

        });

        res.status(200).json({

            totalChits: totalChits,

            activeChits: activeChits,

            completedChits: completedChits,

            totalPaidAmount: totalPaidAmount,

            remainingAmount: remainingAmount

        });

    } catch (error) {

        sendServerError(res, "Error getting group savings summary", error);

    }

});


module.exports = router;
