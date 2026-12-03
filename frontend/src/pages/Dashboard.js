
import React, { useState, useEffect } from "react";
import "../styles/Dashboard.css";
import {
    apiRequest,
    getCurrentMonth,
    formatDate,
    formatMonth,
    formatMoney
} from "../utils/helpers";

const EMPTY_SUMMARY = {
    currentMonthSalary: 0,
    currentMonthOtherIncome: 0,
    currentMonthIncome: 0,
    currentMonthExpenses: 0,
    currentMonthRemaining: 0,
    currentMonthBalance: 0,
    carriedForwardBalance: 0,
    salaryCredited: false,
    currentMonthGroupSavings: 0,
    currentMonthLoanPayments: 0,
    openingBalance: 0,
    closingBalance: 0,
    monthlyCashFlow: {
        moneyIn: 0,
        moneyOut: 0,
        net: 0,
        moneyLent: 0,
        lentReceived: 0,
        moneyBorrowed: 0,
        borrowedRepaid: 0,
        loanPayments: 0,
        groupSavings: 0
    },
    recentExpenses: [],
    availableBalance: 0,
    moneyLentPending: 0,
    moneyBorrowedPending: 0,
    totalLoanOutstanding: 0,
    groupSavingsRemaining: 0
};

function Dashboard() {

    const currentMonth = getCurrentMonth();

    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    const [summary, setSummary] = useState(EMPTY_SUMMARY);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [monthlyBudget, setMonthlyBudget] = useState(
        Number(localStorage.getItem("monthlyBudget")) || 0
    );

    const [budgetInput, setBudgetInput] = useState(
        localStorage.getItem("monthlyBudget") || ""
    );

    const [budgetError, setBudgetError] = useState("");

    useEffect(function () {

        let active = true;

        async function loadSummary() {

            try {

                setLoading(true);

                const data = await apiRequest(
                    "/api/dashboard/summary?month=" + selectedMonth,
                    "GET"
                );

                if (active) {
                    setSummary({ ...EMPTY_SUMMARY, ...data });
                    setError("");
                }

            } catch (err) {

                if (active) {
                    setError(err.message || "Unable to load dashboard");
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }

        loadSummary();

        return function () {
            active = false;
        };

    }, [selectedMonth]);

    const isCurrentMonth = selectedMonth === currentMonth;
    const monthName = formatMonth(selectedMonth);
    const cashFlow = summary.monthlyCashFlow || EMPTY_SUMMARY.monthlyCashFlow;
    const monthlyExpenses = Number(summary.currentMonthExpenses || 0);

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

    const recentExpenses = summary.recentExpenses || [];

    return (

        <div className="dashboard-page">

            <div className="dashboard-welcome">

                <div>
                    <p className="dashboard-small-title">OVERVIEW</p>
                    <h2>My Dashboard</h2>
                    <p>Track your money, manage your future.</p>
                </div>

                <div className="dashboard-month-picker">
                    <label htmlFor="dashboard-month">Month</label>
                    <input
                        id="dashboard-month"
                        type="month"
                        value={selectedMonth}
                        max="9999-12"
                        onChange={function (e) {
                            if (e.target.value !== "") {
                                setSelectedMonth(e.target.value);
                            }
                        }}
                    />
                    {!isCurrentMonth && (
                        <button
                            type="button"
                            onClick={function () {
                                setSelectedMonth(currentMonth);
                            }}
                        >
                            This month
                        </button>
                    )}
                </div>

            </div>

            {error !== "" && (
                <p className="budget-error dashboard-error">{error}</p>
            )}

            <div className="dashboard-balance-row">

                <div className="month-balance-card">

                    <div className="balance-card-top">
                        <span>{isCurrentMonth ? "Current Month Balance" : monthName + " Balance"}</span>
                        <span className="month-balance-tag">{monthName}</span>
                    </div>

                    <h1>{loading ? "..." : formatMoney(summary.currentMonthBalance)}</h1>

                    <p>Income - Expenses of {monthName} only</p>

                    <div className="month-balance-split">

                        <div>
                            <span>Income</span>
                            <strong>{formatMoney(summary.currentMonthIncome)}</strong>
                        </div>

                        <div>
                            <span>Expenses</span>
                            <strong>{formatMoney(summary.currentMonthExpenses)}</strong>
                        </div>

                    </div>

                    {!loading && !summary.salaryCredited && (
                        <p className="month-balance-note">
                            Salary for {monthName} has not been credited yet.
                        </p>
                    )}

                </div>

                <div className="balance-main-card">

                    <div className="balance-card-top">
                        <span>◈ Overall Available Balance</span>
                        <span className="balance-status">My Wallet</span>
                    </div>

                    <h1>{loading ? "..." : formatMoney(summary.availableBalance)}</h1>

                    <p>Total cash across all months, including money carried forward</p>

                    <div className="balance-card-bottom">

                        <div>
                            <span>⟲</span>
                            Previous months {formatMoney(summary.carriedForwardBalance)}
                        </div>

                        <div>
                            <span>⇅</span>
                            {monthName} cash flow {formatMoney(cashFlow.net)}
                        </div>

                    </div>

                </div>

            </div>

            <div className="dashboard-section-heading">
                <h3>{monthName} Summary</h3>
                <p>Salary, income and expenses of this month only</p>
            </div>

            <div className="dashboard-cards">

                <div className="dashboard-card income-card">
                    <div className="dashboard-card-icon">₹</div>
                    <p>{isCurrentMonth ? "Current Month Salary" : "Salary"}</p>
                    <h3>{formatMoney(summary.currentMonthSalary)}</h3>
                    <span>Salary for {monthName}</span>
                </div>

                <div className="dashboard-card income-card">
                    <div className="dashboard-card-icon">↗</div>
                    <p>{isCurrentMonth ? "Current Month Income" : "Total Income"}</p>
                    <h3>{formatMoney(summary.currentMonthIncome)}</h3>
                    <span>Salary + Other Income ({formatMoney(summary.currentMonthOtherIncome)})</span>
                </div>

                <div className="dashboard-card expense-card">
                    <div className="dashboard-card-icon">↘</div>
                    <p>{isCurrentMonth ? "Current Month Expenses" : "Expenses"}</p>
                    <h3>{formatMoney(summary.currentMonthExpenses)}</h3>
                    <span>Spending in {monthName}</span>
                </div>

                <div className="dashboard-card borrowed-card">
                    <div className="dashboard-card-icon">=</div>
                    <p>{isCurrentMonth ? "Current Month Balance" : "Month Balance"}</p>
                    <h3>{formatMoney(summary.currentMonthBalance)}</h3>
                    <span>Income - Expenses ({monthName} only)</span>
                </div>

            </div>

            <div className="dashboard-section-heading">
                <h3>Pending &amp; Outstanding</h3>
                <p>Balances that continue across months</p>
            </div>

            <div className="dashboard-cards">

                <div className="dashboard-card lent-card">
                    <div className="dashboard-card-icon">↗</div>
                    <p>Money Lent Pending</p>
                    <h3>{formatMoney(summary.moneyLentPending)}</h3>
                    <span>Pending to receive</span>
                </div>

                <div className="dashboard-card borrowed-card">
                    <div className="dashboard-card-icon">↙</div>
                    <p>Money Borrowed Pending</p>
                    <h3>{formatMoney(summary.moneyBorrowedPending)}</h3>
                    <span>Pending to repay</span>
                </div>

                <div className="dashboard-card expense-card">
                    <div className="dashboard-card-icon">⌂</div>
                    <p>Total Loan Outstanding</p>
                    <h3>{formatMoney(summary.totalLoanOutstanding)}</h3>
                    <span>Remaining loan balance</span>
                </div>

                <div className="dashboard-card income-card">
                    <div className="dashboard-card-icon">◎</div>
                    <p>Group Savings</p>
                    <h3>{formatMoney(summary.currentMonthGroupSavings)}</h3>
                    <span>Paid in {monthName}</span>
                </div>

            </div>

            <div className="monthly-budget-section">

                <div className="budget-heading">
                    <div>
                        <h3>Monthly Cash Flow</h3>
                        <p>All money in and out during {monthName}</p>
                    </div>
                    <span>⇅</span>
                </div>

                <div className="cashflow-list">

                    <div className="cashflow-row">
                        <span>Carried Forward from Previous Months</span>
                        <strong>{formatMoney(summary.openingBalance)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Income (Salary + Other)</span>
                        <strong className="cashflow-in">+ {formatMoney(summary.currentMonthIncome)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Received from Money Lent</span>
                        <strong className="cashflow-in">+ {formatMoney(cashFlow.lentReceived)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Money Borrowed</span>
                        <strong className="cashflow-in">+ {formatMoney(cashFlow.moneyBorrowed)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Expenses</span>
                        <strong className="cashflow-out">- {formatMoney(summary.currentMonthExpenses)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Money Lent</span>
                        <strong className="cashflow-out">- {formatMoney(cashFlow.moneyLent)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Borrowed Money Repaid</span>
                        <strong className="cashflow-out">- {formatMoney(cashFlow.borrowedRepaid)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Loan Installments</span>
                        <strong className="cashflow-out">- {formatMoney(cashFlow.loanPayments)}</strong>
                    </div>

                    <div className="cashflow-row">
                        <span>Group Savings Contributions</span>
                        <strong className="cashflow-out">- {formatMoney(cashFlow.groupSavings)}</strong>
                    </div>

                    <div className="cashflow-row cashflow-total">
                        <span>Net Cash Flow</span>
                        <strong>{formatMoney(cashFlow.net)}</strong>
                    </div>

                    <div className="cashflow-row cashflow-total">
                        <span>Overall Balance at Month End</span>
                        <strong>{formatMoney(summary.closingBalance)}</strong>
                    </div>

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
                                <h2>{formatMoney(monthlyBudget)}</h2>
                            </div>

                            <div>
                                <p>Spent in {monthName}</p>
                                <h2>{formatMoney(monthlyExpenses)}</h2>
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
                                <strong>{formatMoney(remainingBudget)}</strong>
                            </div>

                        ) : (

                            <div className="budget-warning">
                                <strong>Budget Exceeded!</strong>
                                <p>
                                    You spent {formatMoney(Math.abs(remainingBudget))}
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
                        <p>Your spending in {monthName}</p>
                    </div>

                    <span>↗</span>
                </div>

                {recentExpenses.length === 0 ? (

                    <div className="empty-expenses">
                        <div className="empty-expense-icon">₹</div>
                        <h4>No Expenses in {monthName}</h4>
                        <p>Your spending activity will appear here.</p>
                    </div>

                ) : (

                    recentExpenses.map(function (expense) {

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
                                        {formatDate(expense.date)}
                                    </span>
                                </div>

                                <h4 className="recent-expense-amount">
                                    - {formatMoney(expense.amount)}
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
