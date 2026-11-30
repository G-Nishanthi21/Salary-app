
const express = require("express");

const Salary = require("../models/Salary");
const Expense = require("../models/Expense");
const OtherIncome = require("../models/OtherIncome");
const Savings = require("../models/Savings");
const Loan = require("../models/Loan");

const auth = require("../middlewaree/auth");

const router = express.Router();


// Monthly Report

router.get("/monthly", auth, async function (req, res) {

    try {

        const month = req.query.month;

        if (!month) {

            return res.status(400).json({
                message: "Please select a month"
            });

        }

        const startDate = new Date(month + "-01");

        if (isNaN(startDate.getTime()) || !/^\d{4}-\d{2}$/.test(month)) {

            return res.status(400).json({
                message: "Invalid month format. Use YYYY-MM"
            });

        }

        const endDate = new Date(startDate);

        endDate.setMonth(endDate.getMonth() + 1);


        const salary = await Salary.find({

            userId: req.userId,

            date: {
                $gte: startDate,
                $lt: endDate
            }

        });


        const expenses = await Expense.find({

            userId: req.userId,

            date: {
                $gte: startDate,
                $lt: endDate
            }

        });


        const otherIncome = await OtherIncome.find({

            userId: req.userId,

            date: {
                $gte: startDate,
                $lt: endDate
            }

        });


        const savings = await Savings.find({

            userId: req.userId,

            date: {
                $gte: startDate,
                $lt: endDate
            }

        });


        const loans = await Loan.find({

            userId: req.userId,

            date: {
                $gte: startDate,
                $lt: endDate
            }

        });


        let totalSalary = 0;
        let totalExpenses = 0;
        let totalOtherIncome = 0;
        let totalSavings = 0;
        let moneyLent = 0;
        let moneyBorrowed = 0;


        salary.forEach(function (item) {

            totalSalary = totalSalary + item.amount;

        });


        expenses.forEach(function (item) {

            totalExpenses = totalExpenses + item.amount;

        });


        otherIncome.forEach(function (item) {

            totalOtherIncome = totalOtherIncome + item.amount;

        });


        savings.forEach(function (item) {

            totalSavings = totalSavings + item.amount;

        });


        loans.forEach(function (item) {

            if (item.loanType === "Lent") {

                moneyLent = moneyLent + item.amount;

            } else if (item.loanType === "Borrowed") {

                moneyBorrowed = moneyBorrowed + item.amount;

            }

        });


        const totalIncome = totalSalary + totalOtherIncome;

        const availableBalance = totalIncome - totalExpenses - totalSavings;


        res.status(200).json({

            selectedMonth: month,

            totalSalary: totalSalary,

            totalOtherIncome: totalOtherIncome,

            totalIncome: totalIncome,

            totalExpenses: totalExpenses,

            totalSavings: totalSavings,

            moneyLent: moneyLent,

            moneyBorrowed: moneyBorrowed,

            availableBalance: availableBalance

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting monthly report",

            error: error.message

        });

    }

});


module.exports = router;
