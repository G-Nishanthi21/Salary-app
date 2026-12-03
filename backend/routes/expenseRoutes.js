const express = require("express");
const Expense = require("../models/Expense");
const ExpenseCategory = require("../models/ExpenseCategory");
const auth = require("../middlewaree/auth");
const { afterFinanceChange } = require("../services/financeService");

const router = express.Router();

// Built-in categories available to every user
const DEFAULT_CATEGORIES = ["Food", "Petrol", "Shopping", "Travel", "Bills", "Other"];

// ADD EXPENSE API

router.post("/add", auth, async function (req, res) {

    try {

        const amount = req.body.amount;
        const category = typeof req.body.category === "string" ? req.body.category.trim() : req.body.category;
        const description = req.body.description;
        const date = req.body.date;

        if (!amount || !category || !date) {

            return res.status(400).json({
                message: "Amount, category and date are required"
            });

        }

        if (Number(amount) <= 0 || isNaN(Number(amount))) {

            return res.status(400).json({
                message: "Enter a valid expense amount"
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

        afterFinanceChange(req.userId, [expense.date]);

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
        }).sort({ date: -1, createdAt: -1 });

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

        const oldDate = expense.date;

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

        afterFinanceChange(req.userId, [oldDate, expense.date]);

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

        afterFinanceChange(req.userId, [expense.date]);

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

// GET EXPENSE CATEGORIES (default + user's custom categories)

router.get("/category/all", auth, async function (req, res) {

    try {

        const customCategories = await ExpenseCategory.find({
            userId: req.userId
        }).sort({ createdAt: 1 });

        const customNames = customCategories.map(function (item) {
            return item.name;
        });

        res.status(200).json({
            message: "Categories fetched successfully",
            defaultCategories: DEFAULT_CATEGORIES,
            customCategories: customNames,
            categories: DEFAULT_CATEGORIES.concat(customNames)
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// ADD CUSTOM EXPENSE CATEGORY

router.post("/category/add", auth, async function (req, res) {

    try {

        let name = req.body.name;

        if (typeof name !== "string") {
            name = "";
        }

        // Remove extra spaces: "  Medical   Bills " -> "Medical Bills"
        name = name.trim().replace(/\s+/g, " ");

        if (name === "") {

            return res.status(400).json({
                message: "Category name cannot be empty"
            });

        }

        if (name.length > 30) {

            return res.status(400).json({
                message: "Category name must be 30 characters or less"
            });

        }

        if (name.toLowerCase() === "+ add new category" || name.toLowerCase() === "add new category") {

            return res.status(400).json({
                message: "Please enter a different category name"
            });

        }

        const nameLower = name.toLowerCase();

        let isDefault = false;

        DEFAULT_CATEGORIES.forEach(function (category) {
            if (category.toLowerCase() === nameLower) {
                isDefault = true;
            }
        });

        const existing = await ExpenseCategory.findOne({
            userId: req.userId,
            nameLower: nameLower
        });

        if (isDefault || existing) {

            return res.status(400).json({
                message: "Category \"" + name + "\" already exists"
            });

        }

        const category = new ExpenseCategory({
            userId: req.userId,
            name: name,
            nameLower: nameLower
        });

        try {

            await category.save();

        } catch (saveError) {

            if (saveError && saveError.code === 11000) {

                return res.status(400).json({
                    message: "Category \"" + name + "\" already exists"
                });

            }

            throw saveError;

        }

        res.status(201).json({
            message: "Category added successfully",
            category: category.name
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// DELETE CUSTOM EXPENSE CATEGORY
// Only removes the category from the user's list. Expenses that already use
// this category keep their original category name in history and reports.

router.delete("/category/delete/:name", auth, async function (req, res) {

    try {

        const name = String(req.params.name || "").trim();
        const nameLower = name.toLowerCase();

        if (name === "") {

            return res.status(400).json({
                message: "Category name is required"
            });

        }

        let isDefault = false;

        DEFAULT_CATEGORIES.forEach(function (category) {
            if (category.toLowerCase() === nameLower) {
                isDefault = true;
            }
        });

        if (isDefault) {

            return res.status(400).json({
                message: "Default categories cannot be deleted"
            });

        }

        // userId in the filter makes sure users can only delete their own categories
        const deleted = await ExpenseCategory.findOneAndDelete({
            userId: req.userId,
            nameLower: nameLower
        });

        if (!deleted) {

            return res.status(404).json({
                message: "Category not found"
            });

        }

        res.status(200).json({
            message: "Category \"" + deleted.name + "\" deleted successfully",
            category: deleted.name
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

module.exports = router;
