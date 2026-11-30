
import React, { useState, useEffect } from "react";
import API_URL from "../api";
import "../styles/Dashboard.css";

function Dashboard() {

    const [salaryHistory, setSalaryHistory] = useState([]);
    const [otherIncome, setOtherIncome] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [loans, setLoans] = useState([]);

    const [monthlyBudget, setMonthlyBudget] = useState(
        Number(localStorage.getItem("monthlyBudget")) || 0
    );

    const [budgetInput, setBudgetInput] = useState(
        localStorage.getItem("monthlyBudget") || ""
    );

    const [budgetError, setBudgetError] = useState("");

    useEffect(function () {

        const token = localStorage.getItem("userToken");

        fetch(API_URL + "/api/salary/all", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.salaries) {
                setSalaryHistory(data.salaries);
            }

        });

        fetch(API_URL + "/api/other-income/all", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.otherIncome) {
                setOtherIncome(data.otherIncome);
            }

        });

        fetch(API_URL + "/api/expense/all", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.expenses) {
                setExpenses(data.expenses);
            }

        });

        fetch(API_URL + "/api/loan/all", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.loans) {
                setLoans(data.loans);
            }

        });

    }, []);

    let today = new Date();

    let currentMonth =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0");

    let totalSalary = 0;
    let totalOtherIncome = 0;
    let totalExpenses = 0;
    let totalLent = 0;
    let totalBorrowed = 0;
    let monthlyExpenses = 0;

    salaryHistory.forEach(function (salary) {
        totalSalary = totalSalary + Number(salary.amount);
    });

    otherIncome.forEach(function (income) {
        totalOtherIncome = totalOtherIncome + Number(income.amount);
    });

    expenses.forEach(function (expense) {

        totalExpenses = totalExpenses + Number(expense.amount);

        if (expense.date && String(expense.date).substring(0, 7) === currentMonth) {
            monthlyExpenses = monthlyExpenses + Number(expense.amount);
        }

    });

    loans.forEach(function (loan) {

        if (loan.status === "Pending") {

            if (loan.loanType === "Lent") {
                totalLent = totalLent + Number(loan.amount);
            } else if (loan.loanType === "Borrowed") {
                totalBorrowed = totalBorrowed + Number(loan.amount);
            }

        }

    });

    let totalIncome = totalSalary + totalOtherIncome;

    let availableBalance = totalIncome - totalExpenses - totalLent + totalBorrowed;

    let remainingBudget = monthlyBudget - monthlyExpenses;

    let budgetPercentage = 0;

    if (monthlyBudget > 0) {
        budgetPercentage = (monthlyExpenses / monthlyBudget) * 100;
    }

    if (budgetPercentage > 100) {
        budgetPercentage = 100;
    }

    function saveBudget() {

        if (budgetInput === "" || Number(budgetInput) <= 0) {
            setBudgetError("Please enter a valid budget amount");
        } else {
            setMonthlyBudget(Number(budgetInput));
            localStorage.setItem("monthlyBudget", Number(budgetInput));
            setBudgetError("");
        }

    }

    useEffect(function () {
        localStorage.setItem("monthlyBudget", monthlyBudget);
    }, [monthlyBudget]);

    return (

        <div className="dashboard-page">

            <div className="dashboard-welcome">

                <div>
                    <p className="dashboard-small-title">OVERVIEW</p>
                    <h2>My Dashboard</h2>
                    <p>Track your money, manage your future.</p>
                </div>

                <div className="dashboard-date">
                    <span>▦</span>
                    {new Date().toLocaleDateString("en-IN")}
                </div>

            </div>

            <div className="balance-main-card">

                <div className="balance-card-top">
                    <span>◈ Total Balance</span>
                    <span className="balance-status">My Wallet</span>
                </div>

                <h1>₹{availableBalance.toLocaleString("en-IN")}</h1>

                <p>Your available cash balance</p>

                <div className="balance-card-bottom">

                    <div>
                        <span>↗</span>
                        Income ₹{totalIncome.toLocaleString("en-IN")}
                    </div>

                    <div>
                        <span>↘</span>
                        Expenses ₹{totalExpenses.toLocaleString("en-IN")}
                    </div>

                </div>

            </div>

            <div className="dashboard-section-heading">
                <h3>Financial Summary</h3>
                <p>Your money overview</p>
            </div>

            <div className="dashboard-cards">

                <div className="dashboard-card income-card">
                    <div className="dashboard-card-icon">↗</div>
                    <p>Total Income</p>
                    <h3>₹{totalIncome.toLocaleString("en-IN")}</h3>
                    <span>Salary + Other Income</span>
                </div>

                <div className="dashboard-card expense-card">
                    <div className="dashboard-card-icon">↘</div>
                    <p>Total Expenses</p>
                    <h3>₹{totalExpenses.toLocaleString("en-IN")}</h3>
                    <span>Your total spending</span>
                </div>

                <div className="dashboard-card lent-card">
                    <div className="dashboard-card-icon">↗</div>
                    <p>Money Lent</p>
                    <h3>₹{totalLent.toLocaleString("en-IN")}</h3>
                    <span>Pending to receive</span>
                </div>

                <div className="dashboard-card borrowed-card">
                    <div className="dashboard-card-icon">↙</div>
                    <p>Money Borrowed</p>
                    <h3>₹{totalBorrowed.toLocaleString("en-IN")}</h3>
                    <span>Pending to repay</span>
                </div>

            </div>

            <div className="monthly-budget-section">

                <div className="budget-heading">
                    <div>
                        <h3>Monthly Budget</h3>
                        <p>Manage your monthly spending limit</p>
                    </div>
                    <span>₹</span>
                </div>

                <div className="budget-input-area">

                    <input
                        type="number"
                        placeholder="Enter monthly budget"
                        value={budgetInput}
                        onChange={function (e) {
                            setBudgetInput(e.target.value);
                            setBudgetError("");
                        }}
                    />

                    <button onClick={saveBudget}>
                        Save Budget
                    </button>

                </div>

                {budgetError !== "" && (
                    <p className="budget-error">{budgetError}</p>
                )}

                {monthlyBudget === 0 ? (

                    <div className="budget-empty">
                        <h4>Set Your Monthly Budget</h4>
                        <p>Enter an amount to start tracking your monthly expenses.</p>
                    </div>

                ) : (

                    <div className="budget-details">

                        <div className="budget-amount-row">
                            <div>
                                <p>Monthly Budget</p>
                                <h2>₹{monthlyBudget.toLocaleString("en-IN")}</h2>
                            </div>

                            <div>
                                <p>Spent This Month</p>
                                <h2>₹{monthlyExpenses.toLocaleString("en-IN")}</h2>
                            </div>
                        </div>

                        <div className="budget-progress-info">
                            <span>Budget Used</span>
                            <strong>{Math.round(budgetPercentage)}%</strong>
                        </div>

                        <div className="budget-progress-bar">
                            <div
                                className={
                                    monthlyExpenses > monthlyBudget
                                        ? "budget-progress-fill budget-over"
                                        : "budget-progress-fill"
                                }
                                style={{ width: budgetPercentage + "%" }}
                            ></div>
                        </div>

                        {remainingBudget >= 0 ? (

                            <div className="budget-remaining">
                                <span>Remaining Budget</span>
                                <strong>₹{remainingBudget.toLocaleString("en-IN")}</strong>
                            </div>

                        ) : (

                            <div className="budget-warning">
                                <strong>Budget Exceeded!</strong>
                                <p>
                                    You spent ₹{Math.abs(remainingBudget).toLocaleString("en-IN")}
                                    {" "}more than your monthly budget.
                                </p>
                            </div>

                        )}

                    </div>

                )}

            </div>

            <div className="recent-expenses">

                <div className="recent-heading">
                    <div>
                        <h3>Recent Expenses</h3>
                        <p>Your latest spending activity</p>
                    </div>

                    <span>↗</span>
                </div>

                {expenses.length === 0 ? (

                    <div className="empty-expenses">
                        <div className="empty-expense-icon">₹</div>
                        <h4>No Expenses Yet</h4>
                        <p>Your spending activity will appear here.</p>
                    </div>

                ) : (

                    expenses.map(function (expense) {

                        return (

                            <div
                                className="recent-expense-item"
                                key={expense._id}
                            >

                                <div className="expense-category-icon">
                                    ₹
                                </div>

                                <div className="recent-expense-details">
                                    <h4>{expense.category}</h4>
                                    <p>{expense.description || "Expense"}</p>
                                    <span>
                                        {new Date(expense.date).toLocaleDateString("en-IN")}
                                    </span>
                                </div>

                                <h4 className="recent-expense-amount">
                                    - ₹{Number(expense.amount).toLocaleString("en-IN")}
                                </h4>

                            </div>

                        );

                    })

                )}

            </div>

        </div>

    );

}

export default Dashboard;
