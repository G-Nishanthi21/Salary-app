
const express = require("express");

const Salary = require("../models/Salary");
const Expense = require("../models/Expense");
const OtherIncome = require("../models/OtherIncome");
const Savings = require("../models/Savings");
const Loan = require("../models/Loan");

const auth = require("../middlewaree/auth");

const router = express.Router();


// Get All Transactions

router.get("/all", auth, async function (req, res) {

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


        const transactions = [];


        salary.forEach(function (item) {

            transactions.push({

                id: item._id,
                title: "Salary",
                category: "Salary",
                type: "Income",
                amount: item.amount,
                date: item.date,
                description: item.description

            });

        });


        expenses.forEach(function (item) {

            transactions.push({

                id: item._id,
                title: item.description,
                category: item.category,
                type: "Expense",
                amount: item.amount,
                date: item.date,
                description: item.description

            });

        });


        otherIncome.forEach(function (item) {

            transactions.push({

                id: item._id,
                title: item.title,
                category: item.category,
                type: "Income",
                amount: item.amount,
                date: item.date,
                description: item.description

            });

        });


        savings.forEach(function (item) {

            transactions.push({

                id: item._id,
                title: "Savings",
                category: "Savings",
                type: "Savings",
                amount: item.amount,
                date: item.date,
                description: item.description

            });

        });


        loans.forEach(function (item) {

            transactions.push({

                id: item._id,
                title: item.personName,
                category: "Loan",
                type: item.loanType,
                amount: item.amount,
                date: item.date,
                description: item.description

            });

        });


        transactions.sort(function (a, b) {

            return new Date(b.date) - new Date(a.date);

        });


        res.status(200).json({

            totalTransactions: transactions.length,

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error getting transactions",

            error: error.message

        });

    }

});

 // Filter Transactions

router.get("/filter", auth, async function (req, res) {

    try {

        const filter = req.query.type;

        const transactions = [];


        if (filter === "All") {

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


            salary.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: "Salary",
                    category: "Salary",
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });


            expenses.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.description,
                    category: item.category,
                    type: "Expense",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });


            otherIncome.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.title,
                    category: item.category,
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });


            savings.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: "Savings",
                    category: "Savings",
                    type: "Savings",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });


            loans.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.personName,
                    category: "Loan",
                    type: item.loanType,
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });

        } else if (filter === "Income") {

            const salary = await Salary.find({
                userId: req.userId
            });

            const otherIncome = await OtherIncome.find({
                userId: req.userId
            });


            salary.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: "Salary",
                    category: "Salary",
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });


            otherIncome.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.title,
                    category: item.category,
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });

        } else if (filter === "Expense") {

            const expenses = await Expense.find({
                userId: req.userId
            });

            expenses.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.description,
                    category: item.category,
                    type: "Expense",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });

        } else if (filter === "Savings") {

            const savings = await Savings.find({
                userId: req.userId
            });

            savings.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: "Savings",
                    category: "Savings",
                    type: "Savings",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });

        } else if (filter === "Lent" || filter === "Borrowed") {

            const loans = await Loan.find({
                userId: req.userId,
                loanType: filter
            });

            loans.forEach(function (item) {

                transactions.push({
                    id: item._id,
                    title: item.personName,
                    category: "Loan",
                    type: item.loanType,
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            });

        } else {

            return res.status(400).json({
                message: "Invalid transaction filter"
            });

        }


        transactions.sort(function (a, b) {

            return new Date(b.date) - new Date(a.date);

        });


        res.status(200).json({

            filter: filter,

            totalTransactions: transactions.length,

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error filtering transactions",

            error: error.message

        });

    }

});



 // Search Transactions

router.get("/search", auth, async function (req, res) {

    try {

        const search = req.query.search;

        if (!search) {

            return res.status(400).json({
                message: "Please enter a search value"
            });

        }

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


        const transactions = [];


        salary.forEach(function (item) {

            if (
                "Salary".toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
            ) {

                transactions.push({
                    id: item._id,
                    title: "Salary",
                    category: "Salary",
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            }

        });


        expenses.forEach(function (item) {

            if (
                item.category.toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
            ) {

                transactions.push({
                    id: item._id,
                    title: item.description,
                    category: item.category,
                    type: "Expense",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            }

        });


        otherIncome.forEach(function (item) {

            if (
                item.title.toLowerCase().includes(search.toLowerCase()) ||
                item.category.toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
            ) {

                transactions.push({
                    id: item._id,
                    title: item.title,
                    category: item.category,
                    type: "Income",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            }

        });


        savings.forEach(function (item) {

            if (
                "Savings".toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
            ) {

                transactions.push({
                    id: item._id,
                    title: "Savings",
                    category: "Savings",
                    type: "Savings",
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            }

        });


        loans.forEach(function (item) {

            if (
                item.personName.toLowerCase().includes(search.toLowerCase()) ||
                item.loanType.toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase()))
            ) {

                transactions.push({
                    id: item._id,
                    title: item.personName,
                    category: "Loan",
                    type: item.loanType,
                    amount: item.amount,
                    date: item.date,
                    description: item.description
                });

            }

        });


        transactions.sort(function (a, b) {

            return new Date(b.date) - new Date(a.date);

        });


        res.status(200).json({

            search: search,

            totalTransactions: transactions.length,

            transactions: transactions

        });

    } catch (error) {

        res.status(500).json({

            message: "Error searching transactions",

            error: error.message

        });

    }

});


module.exports = router;
