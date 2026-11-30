
const express = require("express");
const GroupSavings = require("../models/GroupSavings");
const GroupSavingsPayment = require("../models/GroupSavingsPayment");

const auth = require("../middlewaree/auth");

const router = express.Router();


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

        const groupSavings = new GroupSavings({

            userId: req.userId,
            groupName: groupName,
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

        res.status(201).json({
            message: "Group savings added successfully",
            groupSavings: groupSavings
        });

    } catch (error) {

        res.status(500).json({
            message: "Error adding group savings",
            error: error.message
        });

    }

});


// Get All Group Savings

router.get("/all", auth, async function (req, res) {

    try {

        const groupSavings = await GroupSavings.find({
            userId: req.userId
        });

        res.status(200).json({
            groupSavings: groupSavings
        });

    } catch (error) {

        res.status(500).json({
            message: "Error getting group savings",
            error: error.message
        });

    }

});

 // Add Group Savings Payment

router.post("/payment/add", auth, async function (req, res) {

    try {

        const {
            groupSavingsId,
            amount,
            paymentDate,
            description
        } = req.body;

        if (!groupSavingsId || !amount || !paymentDate) {

            return res.status(400).json({
                message: "Please fill all required fields"
            });

        }

        if (amount <= 0) {

            return res.status(400).json({
                message: "Amount must be greater than zero"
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

        if (amount !== groupSavings.paymentAmount) {

            return res.status(400).json({
                message: "Please enter the correct payment amount"
            });

        }

        if (groupSavings.remainingPayments <= 0) {

            return res.status(400).json({
                message: "All payments are already completed"
            });

        }

        const payment = new GroupSavingsPayment({

            userId: req.userId,
            groupSavingsId: groupSavingsId,
            amount: amount,
            paymentDate: paymentDate,
            description: description

        });

        await payment.save();

        groupSavings.paidPayments = groupSavings.paidPayments + 1;

        groupSavings.remainingPayments = groupSavings.totalPayments - groupSavings.paidPayments;

        if (groupSavings.remainingPayments === 0) {

            groupSavings.status = "Completed";

        } else {

            const nextDate = new Date(groupSavings.nextPaymentDate);

            if (groupSavings.frequency === "Weekly") {

                nextDate.setDate(nextDate.getDate() + 7);

            } else {

                nextDate.setMonth(nextDate.getMonth() + 1);

            }

            groupSavings.nextPaymentDate = nextDate;

        }

        await groupSavings.save();

        res.status(201).json({

            message: "Group savings payment added successfully",

            payment: payment,

            paidPayments: groupSavings.paidPayments,

            remainingPayments: groupSavings.remainingPayments,

            nextPaymentDate: groupSavings.nextPaymentDate,

            status: groupSavings.status

        });

    } catch (error) {

        res.status(500).json({
            message: "Error adding payment",
            error: error.message
        });

    }

});


// Get Group Savings Payment History

router.get("/payment/:groupSavingsId", auth, async function (req, res) {

    try {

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

        res.status(500).json({

            message: "Error getting payment history",

            error: error.message

        });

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

        res.status(200).json({

            message: "Group savings updated successfully",

            groupSavings: groupSavings

        });

    } catch (error) {

        res.status(500).json({

            message: "Error updating group savings",

            error: error.message

        });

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

        await GroupSavingsPayment.deleteMany({

            groupSavingsId: req.params.id,
            userId: req.userId

        });

        res.status(200).json({

            message: "Group savings and payment history deleted successfully"

        });

    } catch (error) {

        res.status(500).json({

            message: "Error deleting group savings",

            error: error.message

        });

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

        res.status(500).json({

            message: "Error getting group savings summary",

            error: error.message

        });

    }

});


module.exports = router;
