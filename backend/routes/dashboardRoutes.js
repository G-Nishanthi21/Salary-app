
const express = require("express");

const Salary = require("../models/Salary");
const Expense = require("../models/Expense");
const OtherIncome = require("../models/OtherIncome");
const Savings = require("../models/Savings");
const Loan = require("../models/Loan");

const auth = require("../middlewaree/auth");

const router = express.Router();


// Dashboard Summary

router.get("/summary", auth, async function (req, res) {

    try {

        const salary = await Salary.find({
            userId: req.userId
        });

        const expenses = await Expense.find({
            userId: req.userId
        });

        const otherIncome = await OtherIncome.find({
            userId: req.userId
        });

        const savings = await Savings.find({
            userId: req.userId
        });

        const loans = await Loan.find({
            userId: req.userId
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

            totalSalary: totalSalary,

            totalOtherIncome: totalOtherIncome,

            totalIncome: totalIncome,

            totalExpenses: totalExpenses,

            totalSavings: totalSavings,

            availableBalance: availableBalance,

            moneyLent: moneyLent,

            moneyBorrowed: moneyBorrowed

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting dashboard summary",

            error: error.message

        });

    }

});


module.exports = router;
