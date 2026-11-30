
import React, { useState } from "react";
import "../styles/Transaction.css";

function Transaction(props) {

    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [minAmount, setMinAmount] = useState("");
    const [maxAmount, setMaxAmount] = useState("");

    const salaryHistory = props.salaryHistory || [];
    const otherIncome = props.otherIncome || [];
    const expenses = props.expenses || [];
    const loans = props.loans || [];

    const transactions = [];

    salaryHistory.forEach(function (salary) {

        transactions.push({
            id: salary._id || salary.id,
            title: "Salary",
            category: "Salary",
            type: "Income",
            amount: Number(salary.amount),
            date: salary.date
        });

    });

    otherIncome.forEach(function (income) {

        transactions.push({
            id: income._id || income.id,
            title: income.description,
            category: "Other Income",
            type: "Income",
            amount: Number(income.amount),
            date: income.date
        });

    });

    expenses.forEach(function (expense) {

        transactions.push({
            id: expense._id || expense.id,
            title: expense.description || expense.category,
            category: expense.category,
            type: "Expense",
            amount: Number(expense.amount),
            date: expense.date
        });

    });

    loans.forEach(function (loan) {

        transactions.push({
            id: loan._id || loan.id,
            title: loan.person,
            category: loan.type === "Lent" ? "Money Lent" : "Money Borrowed",
            type: loan.type,
            amount: Number(loan.amount),
            date: loan.date
        });

    });

    const categories = [];

    transactions.forEach(function (transaction) {

        if (!categories.includes(transaction.category)) {
            categories.push(transaction.category);
        }

    });

    const filteredTransactions = [];

    transactions.forEach(function (transaction) {

        let typeMatch = false;
        let categoryMatch = false;
        let searchMatch = false;
        let minMatch = false;
        let maxMatch = false;

        if (filter === "All") {
            typeMatch = true;
        } else if (filter === "Income" && transaction.type === "Income") {
            typeMatch = true;
        } else if (filter === "Expense" && transaction.type === "Expense") {
            typeMatch = true;
        } else if (
            filter === "Loans" &&
            (transaction.type === "Lent" || transaction.type === "Borrowed")
        ) {
            typeMatch = true;
        }

        if (
            categoryFilter === "All" ||
            transaction.category === categoryFilter
        ) {
            categoryMatch = true;
        }

        let searchText = search.toLowerCase();
        let title = String(transaction.title || "").toLowerCase();
        let category = String(transaction.category || "").toLowerCase();

        if (
            title.includes(searchText) ||
            category.includes(searchText)
        ) {
            searchMatch = true;
        }

        if (
            minAmount === "" ||
            transaction.amount >= Number(minAmount)
        ) {
            minMatch = true;
        }

        if (
            maxAmount === "" ||
            transaction.amount <= Number(maxAmount)
        ) {
            maxMatch = true;
        }

        if (
            typeMatch &&
            categoryMatch &&
            searchMatch &&
            minMatch &&
            maxMatch
        ) {
            filteredTransactions.push(transaction);
        }

    });

    filteredTransactions.sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
    });

    let totalIncome = 0;
    let totalExpense = 0;

    filteredTransactions.forEach(function (transaction) {

        if (transaction.type === "Income") {
            totalIncome = totalIncome + transaction.amount;
        } else if (transaction.type === "Expense") {
            totalExpense = totalExpense + transaction.amount;
        }

    });

    function clearFilters() {

        setFilter("All");
        setSearch("");
        setCategoryFilter("All");
        setMinAmount("");
        setMaxAmount("");

    }

    return (

        <div className="transaction-page">

            <h2>Transactions</h2>

            <p className="transaction-subtitle">
                View all your financial activities
            </p>

            <div className="transaction-summary">

                <div className="transaction-summary-card">
                    <p>Income</p>
                    <h3 className="transaction-income">
                        ₹{totalIncome.toLocaleString("en-IN")}
                    </h3>
                </div>

                <div className="transaction-summary-card">
                    <p>Expenses</p>
                    <h3 className="transaction-expense">
                        ₹{totalExpense.toLocaleString("en-IN")}
                    </h3>
                </div>

            </div>

            <div className="transaction-filters">

                <button
                    className={filter === "All" ? "selected-filter" : ""}
                    onClick={() => setFilter("All")}
                >
                    All
                </button>

                <button
                    className={filter === "Income" ? "selected-filter" : ""}
                    onClick={() => setFilter("Income")}
                >
                    Income
                </button>

                <button
                    className={filter === "Expense" ? "selected-filter" : ""}
                    onClick={() => setFilter("Expense")}
                >
                    Expense
                </button>

                <button
                    className={filter === "Loans" ? "selected-filter" : ""}
                    onClick={() => setFilter("Loans")}
                >
                    Loans
                </button>

            </div>

            <div className="transaction-search-filter">

                <h3>Search & Filter</h3>

                <div className="transaction-search-box">
                    <span>⌕</span>

                    <input
                        type="text"
                        placeholder="Search name or description..."
                        value={search}
                        onChange={function (e) {
                            setSearch(e.target.value);
                        }}
                    />
                </div>

                <div className="transaction-filter-row">

                    <div className="transaction-filter-field">

                        <label>Category</label>

                        <select
                            value={categoryFilter}
                            onChange={function (e) {
                                setCategoryFilter(e.target.value);
                            }}
                        >
                            <option value="All">All Categories</option>

                            {categories.map(function (category, index) {

                                return (
                                    <option key={index} value={category}>
                                        {category}
                                    </option>
                                );

                            })}

                        </select>

                    </div>

                    <div className="transaction-filter-field">

                        <label>Minimum Amount</label>

                        <input
                            type="number"
                            placeholder="Min ₹"
                            value={minAmount}
                            onChange={function (e) {
                                setMinAmount(e.target.value);
                            }}
                        />

                    </div>

                    <div className="transaction-filter-field">

                        <label>Maximum Amount</label>

                        <input
                            type="number"
                            placeholder="Max ₹"
                            value={maxAmount}
                            onChange={function (e) {
                                setMaxAmount(e.target.value);
                            }}
                        />

                    </div>

                </div>

                <div className="transaction-filter-bottom">

                    <span>
                        {filteredTransactions.length} Transactions Found
                    </span>

                    <button onClick={clearFilters}>
                        Clear Filters
                    </button>

                </div>

            </div>

            <div className="transaction-history">

                <h3>Transaction History</h3>

                {filteredTransactions.length === 0 ? (

                    <p className="no-transactions">
                        No transactions found
                    </p>

                ) : (

                    filteredTransactions.map(function (transaction, index) {

                        return (

                            <div
                                className="transaction-item"
                                key={transaction.type + "-" + transaction.id + "-" + index}
                            >

                                <div className="transaction-details">

                                    <h4>{transaction.title}</h4>

                                    <p>{transaction.category}</p>

                                    <span>{transaction.date}</span>

                                </div>

                                <div className="transaction-amount">

                                    <h4 className={
                                        transaction.type === "Income"
                                            ? "transaction-income"
                                            : transaction.type === "Expense"
                                                ? "transaction-expense"
                                                : "transaction-loan"
                                    }>
                                        {transaction.type === "Income" ? "+" :
                                            transaction.type === "Expense" ? "-" : ""}
                                        ₹{transaction.amount.toLocaleString("en-IN")}
                                    </h4>

                                    <span>{transaction.type}</span>

                                </div>

                            </div>

                        );

                    })

                )}

            </div>

        </div>

    );

}

export default Transaction;
