
const express = require("express");
const Savings = require("../models/Savings");
const auth = require("../middlewaree/auth");

const router = express.Router();

// ADD SAVINGS API

router.post("/add", auth, async function (req, res) {

    try {

        const amount = req.body.amount;
        const date = req.body.date;
        const description = req.body.description;

        if (!amount || !date) {

            return res.status(400).json({
                message: "Amount and date are required"
            });

        }

        const savings = new Savings({

            userId: req.userId,
            amount: amount,
            date: date,
            description: description

        });

        await savings.save();

        res.status(201).json({
            message: "Savings added successfully",
            savings: savings
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET ALL SAVINGS API

router.get("/all", auth, async function (req, res) {

    try {

        const savings = await Savings.find({
            userId: req.userId
        });

        res.status(200).json({
            message: "Savings details fetched successfully",
            savings: savings
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// UPDATE SAVINGS API

router.put("/update/:id", auth, async function (req, res) {

    try {

        const savings = await Savings.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!savings) {

            return res.status(404).json({
                message: "Savings not found"
            });

        }

        if (req.body.amount !== undefined) {
            savings.amount = req.body.amount;
        }

        if (req.body.date !== undefined) {
            savings.date = req.body.date;
        }

        if (req.body.description !== undefined) {
            savings.description = req.body.description;
        }

        await savings.save();

        res.status(200).json({
            message: "Savings updated successfully",
            savings: savings
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// DELETE SAVINGS API

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const savings = await Savings.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!savings) {

            return res.status(404).json({
                message: "Savings not found"
            });

        }

        res.status(200).json({
            message: "Savings deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

module.exports = router;
