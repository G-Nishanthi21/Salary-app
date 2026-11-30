
const express = require("express");
const RecurringExpense = require("../models/RecurringExpense");
const auth = require("../middlewaree/auth");

const router = express.Router();

// ADD RECURRING EXPENSE

router.post("/add", auth, async function (req, res) {

    try {

        const { paymentName, amount, category, frequency, startDate, description } = req.body;
        const nextPaymentDate = req.body.nextPaymentDate || startDate;

        if (!paymentName || !amount || !category || !frequency || !startDate) {
            return res.status(400).json({
                message: "Payment name, amount, category, frequency and start date are required"
            });
        }

        if (frequency !== "Weekly" && frequency !== "Monthly") {
            return res.status(400).json({
                message: "Invalid frequency"
            });
        }

        const recurringExpense = new RecurringExpense({
            userId: req.userId,
            paymentName: paymentName,
            amount: amount,
            category: category,
            frequency: frequency,
            startDate: startDate,
            nextPaymentDate: nextPaymentDate,
            description: description
        });

        await recurringExpense.save();

        res.status(201).json({
            message: "Recurring expense added successfully",
            recurringExpense: recurringExpense
        });

    } catch (error) {

        res.status(500).json({
            message: "Error adding recurring expense",
            error: error.message
        });

    }

});

// GET ALL RECURRING EXPENSES

router.get("/all", auth, async function (req, res) {

    try {

        const recurringExpenses = await RecurringExpense.find({
            userId: req.userId
        }).sort({ nextPaymentDate: 1 });

        res.status(200).json({
            message: "Recurring expenses fetched successfully",
            recurringExpenses: recurringExpenses
        });

    } catch (error) {

        res.status(500).json({
            message: "Error getting recurring expenses",
            error: error.message
        });

    }

});

// UPDATE RECURRING EXPENSE

router.put("/update/:id", auth, async function (req, res) {

    try {

        const recurringExpense = await RecurringExpense.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!recurringExpense) {
            return res.status(404).json({
                message: "Recurring expense not found"
            });
        }

        if (req.body.paymentName !== undefined) {
            recurringExpense.paymentName = req.body.paymentName;
        }

        if (req.body.amount !== undefined) {
            recurringExpense.amount = req.body.amount;
        }

        if (req.body.category !== undefined) {
            recurringExpense.category = req.body.category;
        }

        if (req.body.frequency !== undefined) {

            if (
                req.body.frequency !== "Weekly" &&
                req.body.frequency !== "Monthly"
            ) {
                return res.status(400).json({
                    message: "Invalid payment frequency"
                });
            }

            recurringExpense.frequency = req.body.frequency;
        }

        if (req.body.startDate !== undefined) {
            recurringExpense.startDate = req.body.startDate;
        }

        if (req.body.nextPaymentDate !== undefined) {
            recurringExpense.nextPaymentDate = req.body.nextPaymentDate;
        }

        if (req.body.description !== undefined) {
            recurringExpense.description = req.body.description;
        }

        if (req.body.status !== undefined) {

            if (
                req.body.status !== "Active" &&
                req.body.status !== "Paused"
            ) {
                return res.status(400).json({
                    message: "Invalid status"
                });
            }

            recurringExpense.status = req.body.status;
        }

        await recurringExpense.save();

        res.status(200).json({
            message: "Recurring expense updated successfully",
            recurringExpense: recurringExpense
        });

    } catch (error) {

        res.status(500).json({
            message: "Error updating recurring expense",
            error: error.message
        });

    }

});


// DELETE RECURRING EXPENSE

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const recurringExpense = await RecurringExpense.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!recurringExpense) {
            return res.status(404).json({
                message: "Recurring expense not found"
            });
        }

        res.status(200).json({
            message: "Recurring expense deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Error deleting recurring expense",
            error: error.message
        });

    }

});

module.exports = router;
