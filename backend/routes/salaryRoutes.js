
const express = require("express");
const Salary = require("../models/Salary");
const auth = require("../middlewaree/auth");

const router = express.Router();

// ADD SALARY API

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

        const salary = new Salary({

            userId: req.userId,
            amount: amount,
            date: date,
            description: description

        });

        await salary.save();

        res.status(201).json({
            message: "Salary added successfully",
            salary: salary
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// GET ALL SALARIES API

router.get("/all", auth, async function (req, res) {

    try {

        const salaries = await Salary.find({
            userId: req.userId
        });

        res.status(200).json({
            message: "Salary details fetched successfully",
            salaries: salaries
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// UPDATE SALARY API

router.put("/update/:id", auth, async function (req, res) {

    try {

        const salary = await Salary.findOne({
            _id: req.params.id,
            userId: req.userId
        });

        if (!salary) {

            return res.status(404).json({
                message: "Salary not found"
            });

        }

        if (req.body.amount !== undefined) {
            salary.amount = req.body.amount;
        }

        if (req.body.date !== undefined) {
            salary.date = req.body.date;
        }

        if (req.body.description !== undefined) {
            salary.description = req.body.description;
        }

        await salary.save();

        res.status(200).json({
            message: "Salary updated successfully",
            salary: salary
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

// DELETE SALARY API

router.delete("/delete/:id", auth, async function (req, res) {

    try {

        const salary = await Salary.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!salary) {

            return res.status(404).json({
                message: "Salary not found"
            });

        }

        res.status(200).json({
            message: "Salary deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "Server error",
            error: error.message
        });

    }

});

module.exports = router;
