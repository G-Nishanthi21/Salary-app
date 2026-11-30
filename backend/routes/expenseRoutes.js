
const express = require("express");
const Expense = require("../models/Expense");
const auth = require("../middlewaree/auth");

const router = express.Router();

// ADD EXPENSE API

router.post("/add", auth, async function (req, res) {

    try {

        const amount = req.body.amount;
        const category = req.body.category;
        const description = req.body.description;
        const date = req.body.date;

        if (!amount || !category || !date) {

            return res.status(400).json({
                message: "Amount, category and date are required"
            });

        }

        const expense = new Expense({

            userId: req.userId,
            amount: amount,
            category: category,
            description: description,
            date: date

        });

        await expense.save();

        res.status(201).json({
            message: "Expense added successfully",
            expense: expense
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET ALL EXPENSES API

router.get("/all", auth, async function (req, res) {

    try {

        const expenses = await Expense.find({
            userId: req.userId
        });

        res.status(200).json({
            message: "Expense details fetched successfully",
            expenses: expenses
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// UPDATE EXPENSE API

router.put("/update/:id", auth, async function (req, res) {

    try {

        const expense = await Expense.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!expense) {

            return res.status(404).json({
                message: "Expense not found"
            });

        }

        if (req.body.amount !== undefined) {
            expense.amount = req.body.amount;
        }

        if (req.body.category !== undefined) {
            expense.category = req.body.category;
        }

        if (req.body.description !== undefined) {
            expense.description = req.body.description;
        }

        if (req.body.date !== undefined) {
            expense.date = req.body.date;
        }

        await expense.save();

        res.status(200).json({
            message: "Expense updated successfully",
            expense: expense
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// DELETE EXPENSE API

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const expense = await Expense.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!expense) {

            return res.status(404).json({
                message: "Expense not found"
            });

        }

        res.status(200).json({
            message: "Expense deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// Update Recurring Expense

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

        if (req.body.paymentName) {
            recurringExpense.paymentName = req.body.paymentName;
        }

        if (req.body.amount) {
            recurringExpense.amount = req.body.amount;
        }

        if (req.body.category) {
            recurringExpense.category = req.body.category;
        }

        if (req.body.frequency) {

            if (req.body.frequency !== "Weekly" && req.body.frequency !== "Monthly") {

                return res.status(400).json({
                    message: "Invalid payment frequency"
                });

            }

            recurringExpense.frequency = req.body.frequency;

        }

        if (req.body.startDate) {
            recurringExpense.startDate = req.body.startDate;
        }

        if (req.body.nextPaymentDate) {
            recurringExpense.nextPaymentDate = req.body.nextPaymentDate;
        }

        if (req.body.description !== undefined) {
            recurringExpense.description = req.body.description;
        }

        if (req.body.status) {

            if (req.body.status !== "Active" && req.body.status !== "Paused") {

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


// Delete Recurring Expense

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
