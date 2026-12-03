
import React, { useState, useEffect } from "react";
import "../styles/Transaction.css";
import {
    apiRequest,
    getCurrentMonth,
    formatDate,
    formatMonth,
    formatMoney
} from "../utils/helpers";

// Which transaction types belong to each filter button
const FILTER_TYPES = {
    Income: ["Income"],
    Expense: ["Expense"],
    Loans: ["Lent", "Lent Received", "Borrowed", "Borrowed Repaid", "Loan Payment"],
    Savings: ["Group Savings", "Savings"]
};

function Transaction() {

    const [filter, setFilter] = useState("All");
    const [search, setSearch] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [minAmount, setMinAmount] = useState("");
    const [maxAmount, setMaxAmount] = useState("");
    const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(function () {

        let active = true;

        async function loadTransactions() {

            try {

                setLoading(true);

                let path = "/api/transaction/all";

                if (selectedMonth !== "All") {
                    path = path + "?month=" + selectedMonth;
                }

                const data = await apiRequest(path, "GET");

                if (active) {
                    setTransactions(data.transactions || []);
                    setError("");
                }

            } catch (err) {

                if (active) {
                    setError(err.message || "Unable to load transactions");
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }

        loadTransactions();

        return function () {
            active = false;
        };

    }, [selectedMonth]);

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
        } else if (FILTER_TYPES[filter] && FILTER_TYPES[filter].includes(transaction.type)) {
            typeMatch = true;
        }

        if (
            categoryFilter === "All" ||
            transaction.category === categoryFilter
        ) {
            categoryMatch = true;
        }

        let searchText = search.toLowerCase();
        let text = (
            String(transaction.title || "") + " " +
            String(transaction.category || "") + " " +
            String(transaction.description || "") + " " +
            String(transaction.type || "")
        ).toLowerCase();

        if (text.includes(searchText)) {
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
    let totalIn = 0;
    let totalOut = 0;

    filteredTransactions.forEach(function (transaction) {

        if (transaction.type === "Income") {
            totalIncome = totalIncome + transaction.amount;
        } else if (transaction.type === "Expense") {
            totalExpense = totalExpense + transaction.amount;
        }

        if (transaction.direction === "in") {
            totalIn = totalIn + transaction.amount;
        } else {
            totalOut = totalOut + transaction.amount;
        }

    });

    function clearFilters() {

        setFilter("All");
        setSearch("");
        setCategoryFilter("All");
        setMinAmount("");
        setMaxAmount("");

    }

    function getAmountClass(transaction) {

        if (transaction.type === "Income") {
            return "transaction-income";
        }

        if (transaction.type === "Expense") {
            return "transaction-expense";
        }

        return "transaction-loan";
    }

    const periodName = selectedMonth === "All" ? "All Months" : formatMonth(selectedMonth);

    return (

        <div className="transaction-page">

            <h2>Transactions</h2>

            <p className="transaction-subtitle">
                View all your financial activities - {periodName}
            </p>

            <div className="transaction-summary">

                <div className="transaction-summary-card">
                    <p>Income</p>
                    <h3 className="transaction-income">
                        {formatMoney(totalIncome)}
                    </h3>
                </div>

                <div className="transaction-summary-card">
                    <p>Expenses</p>
                    <h3 className="transaction-expense">
                        {formatMoney(totalExpense)}
                    </h3>
                </div>

                <div className="transaction-summary-card">
                    <p>{selectedMonth === "All" ? "Balance" : "Month Balance"}</p>
                    <h3 className={totalIncome - totalExpense >= 0 ? "transaction-income" : "transaction-expense"}>
                        {formatMoney(totalIncome - totalExpense)}
                    </h3>
                    <small className="transaction-summary-note">Income - Expenses</small>
                </div>

                <div className="transaction-summary-card">
                    <p>Net Cash Flow</p>
                    <h3 className={totalIn - totalOut >= 0 ? "transaction-income" : "transaction-expense"}>
                        {formatMoney(totalIn - totalOut)}
                    </h3>
                    <small className="transaction-summary-note">
                        In {formatMoney(totalIn)} • Out {formatMoney(totalOut)}
                    </small>
                </div>

            </div>

            <div className="transaction-filters">

                {["All", "Income", "Expense", "Loans", "Savings"].map(function (item) {

                    return (
                        <button
                            key={item}
                            className={filter === item ? "selected-filter" : ""}
                            onClick={() => setFilter(item)}
                        >
                            {item}
                        </button>
                    );

                })}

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

                        <label>Month</label>

                        <div className="transaction-month-row">

                            <input
                                type="month"
                                max="9999-12"
                                value={selectedMonth === "All" ? "" : selectedMonth}
                                onChange={function (e) {
                                    setSelectedMonth(e.target.value === "" ? "All" : e.target.value);
                                    setCategoryFilter("All");
                                }}
                            />

                            <button
                                type="button"
                                className={selectedMonth === "All" ? "transaction-all-months selected-filter" : "transaction-all-months"}
                                onClick={function () {
                                    setSelectedMonth("All");
                                    setCategoryFilter("All");
                                }}
                            >
                                All
                            </button>

                        </div>

                    </div>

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

                {error !== "" && (
                    <p className="no-transactions">{error}</p>
                )}

                {loading ? (

                    <p className="no-transactions">Loading transactions...</p>

                ) : filteredTransactions.length === 0 ? (

                    <p className="no-transactions">
                        No transactions found
                    </p>

                ) : (

                    filteredTransactions.map(function (transaction, index) {

                        return (

                            <div
                                className="transaction-item"
                                key={transaction.entryId || (transaction.type + "-" + transaction.id + "-" + index)}
                            >

                                <div className="transaction-details">

                                    <h4>{transaction.title}</h4>

                                    <p>{transaction.category}</p>

                                    <span>{formatDate(transaction.date)}</span>

                                </div>

                                <div className="transaction-amount">

                                    <h4 className={getAmountClass(transaction)}>
                                        {transaction.direction === "in" ? "+" : "-"}
                                        {formatMoney(transaction.amount)}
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
