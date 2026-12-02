const express = require("express");
const Salary = require("../models/Salary");
const auth = require("../middlewaree/auth");
const { afterFinanceChange } = require("../services/financeService");
const { isValidMonthString, getKolkataMonth } = require("../services/dateHelpers");

const router = express.Router();

// Returns an error message when salaryMonth is invalid, otherwise null
function checkSalaryMonth(salaryMonth) {

    if (salaryMonth === undefined || salaryMonth === null || salaryMonth === "") {
        return null;
    }

    if (!isValidMonthString(salaryMonth)) {
        return "Invalid salary month. Use YYYY-MM";
    }

    return null;
}

// ADD SALARY API

router.post("/add", auth, async function (req, res) {

    try {

        const amount = req.body.amount;
        const date = req.body.date;
        const description = req.body.description;
        const salaryMonth = req.body.salaryMonth;

        if (!amount || !date) {

            return res.status(400).json({
                message: "Amount and date are required"
            });

        }

        if (Number(amount) <= 0 || isNaN(Number(amount))) {

            return res.status(400).json({
                message: "Please enter a valid salary amount"
            });

        }

        const monthError = checkSalaryMonth(salaryMonth);

        if (monthError) {

            return res.status(400).json({
                message: monthError
            });

        }

        const salaryData = {

            userId: req.userId,
            amount: amount,
            date: date,
            description: description

        };

        if (salaryMonth) {
            salaryData.salaryMonth = salaryMonth;
        }

        const salary = new Salary(salaryData);

        await salary.save();

        afterFinanceChange(req.userId, [salary.date, salary.salaryMonth]);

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
        }).sort({ date: -1 });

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

        const oldMonth = salary.salaryMonth || getKolkataMonth(salary.date);

        if (req.body.amount !== undefined) {
            salary.amount = req.body.amount;
        }

        if (req.body.date !== undefined) {
            salary.date = req.body.date;
        }

        if (req.body.description !== undefined) {
            salary.description = req.body.description;
        }

        if (req.body.salaryMonth !== undefined) {

            const monthError = checkSalaryMonth(req.body.salaryMonth);

            if (monthError) {

                return res.status(400).json({
                    message: monthError
                });

            }

            salary.salaryMonth = req.body.salaryMonth || undefined;
        }

        await salary.save();

        afterFinanceChange(req.userId, [oldMonth, salary.date, salary.salaryMonth]);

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

        afterFinanceChange(req.userId, [salary.date, salary.salaryMonth]);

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
