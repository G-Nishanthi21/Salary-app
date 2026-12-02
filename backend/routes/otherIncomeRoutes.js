
const express = require("express");
const OtherIncome = require("../models/OtherIncome");
const auth = require("../middlewaree/auth");
const { afterFinanceChange } = require("../services/financeService");

const router = express.Router();

// ADD OTHER INCOME API

router.post("/add", auth, async function (req, res) {

    try {

        const title = req.body.title;
        const amount = req.body.amount;
        const category = req.body.category;
        const date = req.body.date;
        const description = req.body.description;

        if (!title || !amount || !category || !date) {

            return res.status(400).json({
                message: "Title, amount, category and date are required"
            });

        }

        const otherIncome = new OtherIncome({

            userId: req.userId,
            title: title,
            amount: amount,
            category: category,
            date: date,
            description: description

        });

        await otherIncome.save();

        afterFinanceChange(req.userId, [otherIncome.date]);

        res.status(201).json({
            message: "Other income added successfully",
            otherIncome: otherIncome
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET ALL OTHER INCOME API

router.get("/all", auth, async function (req, res) {

    try {

        const otherIncome = await OtherIncome.find({
            userId: req.userId
        }).sort({ date: -1 });

        res.status(200).json({
            message: "Other income details fetched successfully",
            otherIncome: otherIncome
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// UPDATE OTHER INCOME API

router.put("/update/:id", auth, async function (req, res) {

    try {

        const otherIncome = await OtherIncome.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!otherIncome) {

            return res.status(404).json({
                message: "Other income not found"
            });

        }

        const oldDate = otherIncome.date;

        if (req.body.title !== undefined) {
            otherIncome.title = req.body.title;
        }

        if (req.body.amount !== undefined) {
            otherIncome.amount = req.body.amount;
        }

        if (req.body.category !== undefined) {
            otherIncome.category = req.body.category;
        }

        if (req.body.date !== undefined) {
            otherIncome.date = req.body.date;
        }

        if (req.body.description !== undefined) {
            otherIncome.description = req.body.description;
        }

        await otherIncome.save();

        afterFinanceChange(req.userId, [oldDate, otherIncome.date]);

        res.status(200).json({
            message: "Other income updated successfully",
            otherIncome: otherIncome
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// DELETE OTHER INCOME API

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const otherIncome = await OtherIncome.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!otherIncome) {

            return res.status(404).json({
                message: "Other income not found"
            });

        }

        afterFinanceChange(req.userId, [otherIncome.date]);

        res.status(200).json({
            message: "Other income deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

module.exports = router;
