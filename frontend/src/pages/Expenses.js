import React, { useState, useEffect } from "react";
import "../styles/Expenses.css";
import API_URL from "../api";

function Expenses(props) {

    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("Food");
    const [description, setDescription] = useState("");
    const [expenseDate, setExpenseDate] = useState("");
    const [error, setError] = useState("");

    const [recurringExpenses, setRecurringExpenses] = useState([]);

    const [paymentDates, setPaymentDates] = useState({});

    const [recurringAmount, setRecurringAmount] = useState("");
    const [recurringCategory, setRecurringCategory] = useState("Bills");
    const [recurringDescription, setRecurringDescription] = useState("");
    const [frequency, setFrequency] = useState("Monthly");
    const [startDate, setStartDate] = useState("");
    const [recurringError, setRecurringError] = useState("");

    const [message, setMessage] = useState("");

    const token = localStorage.getItem("userToken");

    useEffect(function () {
        getRecurringExpenses();
    }, []);

    function getRecurringExpenses() {

        fetch(API_URL + "/api/recurring-expense/all", {
            method: "GET",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.recurringExpenses) {
                setRecurringExpenses(data.recurringExpenses);
            }

        })
        .catch(function () {
            setMessage("Unable to load recurring expenses");
        });

    }

    function getTodayDate() {

        const today = new Date();

        const year = today.getFullYear();
        let month = today.getMonth() + 1;
        let day = today.getDate();

        if (month < 10) {
            month = "0" + month;
        }

        if (day < 10) {
            day = "0" + day;
        }

        return year + "-" + month + "-" + day;

    }

    function isValidDate(value) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const parts = value.split("-");

        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        if (year < 1000 || year > 9999) {
            return false;
        }

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day
        ) {
            return true;
        }

        return false;

    }

    function getNextDate(date, selectedFrequency) {

        const currentDate = new Date(date + "T12:00:00");

        if (selectedFrequency === "Weekly") {

            currentDate.setDate(currentDate.getDate() + 7);

        } else {

            const originalDay = currentDate.getDate();

            currentDate.setDate(1);
            currentDate.setMonth(currentDate.getMonth() + 1);

            const lastDay = new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                0
            ).getDate();

            if (originalDay > lastDay) {
                currentDate.setDate(lastDay);
            } else {
                currentDate.setDate(originalDay);
            }

        }

        const year = currentDate.getFullYear();
        let month = currentDate.getMonth() + 1;
        let day = currentDate.getDate();

        if (month < 10) {
            month = "0" + month;
        }

        if (day < 10) {
            day = "0" + day;
        }

        return year + "-" + month + "-" + day;

    }

    // ADD DAILY EXPENSE

    function addExpense(e) {

        e.preventDefault();

        if (amount === "" || expenseDate === "") {
            setError("Please fill all required fields");
            return;
        }

        if (Number(amount) <= 0) {
            setError("Enter a valid expense amount");
            return;
        }

        if (!isValidDate(expenseDate)) {
            setError("Please select a valid expense date");
            return;
        }

        const expenseData = {
            amount: Number(amount),
            category: category,
            description: description,
            date: expenseDate
        };

        fetch(API_URL + "/api/expense/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify(expenseData)
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.expense) {

                props.setExpenses([
                    ...props.expenses,
                    data.expense
                ]);

                setAmount("");
                setCategory("Food");
                setDescription("");
                setExpenseDate("");
                setError("");

            } else {

                setError(data.message);

            }

        })
        .catch(function () {
            setError("Unable to add expense");
        });

    }

    // DELETE DAILY EXPENSE

    function deleteExpense(id) {

        fetch(API_URL + "/api/expense/delete/" + id, {
            method: "DELETE",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.message === "Expense deleted successfully") {

                const updatedExpenses = [];

                props.expenses.forEach(function (expense) {

                    if (expense._id !== id) {
                        updatedExpenses.push(expense);
                    }

                });

                props.setExpenses(updatedExpenses);

            } else {

                setMessage(data.message);

            }

        })
        .catch(function () {
            setMessage("Unable to delete expense");
        });

    }

    // ADD RECURRING EXPENSE

    function addRecurringExpense(e) {

        e.preventDefault();

        if (
            recurringAmount === "" ||
            recurringDescription === "" ||
            startDate === ""
        ) {
            setRecurringError("Please fill all required fields");
            return;
        }

        if (Number(recurringAmount) <= 0) {
            setRecurringError("Enter a valid amount");
            return;
        }

        if (!isValidDate(startDate)) {
            setRecurringError("Please select a valid payment date");
            return;
        }

        const recurringData = {
            paymentName: recurringDescription,
            amount: Number(recurringAmount),
            category: recurringCategory,
            frequency: frequency,
            startDate: startDate,
            nextPaymentDate: startDate,
            description: recurringDescription
        };

        fetch(API_URL + "/api/recurring-expense/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify(recurringData)
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.recurringExpense) {

                setRecurringExpenses([
                    ...recurringExpenses,
                    data.recurringExpense
                ]);

                setRecurringAmount("");
                setRecurringCategory("Bills");
                setRecurringDescription("");
                setFrequency("Monthly");
                setStartDate("");
                setRecurringError("");

            } else {

                setRecurringError(data.message);

            }

        })
        .catch(function () {
            setRecurringError("Unable to add recurring expense");
        });

    }

    // MARK RECURRING EXPENSE AS PAID

    function markAsPaid(recurring) {

        const paidDate = paymentDates[recurring._id];

        if (!paidDate || !isValidDate(paidDate)) {

            setMessage("Please select actual payment date");
            return;

        }

        if (paidDate > getTodayDate()) {

            setMessage("Payment date cannot be a future date");
            return;

        }

        setMessage("");

        const expenseData = {
            amount: Number(recurring.amount),
            category: recurring.category,
            description: recurring.description + " (Recurring)",
            date: paidDate
        };

        fetch(API_URL + "/api/expense/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify(expenseData)
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.expense) {

                props.setExpenses(function (previousExpenses) {

                    return [
                        ...previousExpenses,
                        data.expense
                    ];

                });

                const nextDate = getNextDate(
                    recurring.nextPaymentDate.substring(0, 10),
                    recurring.frequency
                );

                const updateData = {
                    nextPaymentDate: nextDate
                };

                return fetch(
                    API_URL + "/api/recurring-expense/update/" + recurring._id,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                            "Authorization": "Bearer " + token
                        },
                        body: JSON.stringify(updateData)
                    }
                )
                .then(function (response) {
                    return response.json();
                })
                .then(function (updateResponse) {

                    if (updateResponse.recurringExpense) {

                        const updatedRecurring = [];

                        recurringExpenses.forEach(function (item) {

                            if (item._id === recurring._id) {

                                updatedRecurring.push(
                                    updateResponse.recurringExpense
                                );

                            } else {

                                updatedRecurring.push(item);

                            }

                        });

                        setRecurringExpenses(updatedRecurring);

                        setPaymentDates(function (previousDates) {

                            const updatedDates = {
                                ...previousDates
                            };

                            delete updatedDates[recurring._id];

                            return updatedDates;

                        });

                        setMessage("");

                    } else {

                        setMessage(
                            "Expense added, but payment schedule update failed"
                        );

                    }

                })
                .catch(function () {

                    setMessage(
                        "Expense added, but payment schedule update failed"
                    );

                });

            } else {

                setMessage(data.message);

            }

        })
        .catch(function () {
            setMessage("Unable to mark payment as paid");
        });

    }

    // DELETE RECURRING EXPENSE

    function deleteRecurringExpense(id) {

        fetch(API_URL + "/api/recurring-expense/delete/" + id, {
            method: "DELETE",
            headers: {
                "Authorization": "Bearer " + token
            }
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.message === "Recurring expense deleted successfully") {

                const updatedRecurring = [];

                recurringExpenses.forEach(function (recurring) {

                    if (recurring._id !== id) {
                        updatedRecurring.push(recurring);
                    }

                });

                setRecurringExpenses(updatedRecurring);

            } else {

                setMessage(data.message);

            }

        })
        .catch(function () {
            setMessage("Unable to delete expense");
        });

    }

    let totalExpense = 0;

    props.expenses.forEach(function (expense) {
        totalExpense = totalExpense + Number(expense.amount);
    });

    const todayDate = getTodayDate();

    return (

        <div className="expenses-page">

            <h2>Expenses</h2>

            <p className="expenses-subtitle">
                Track your daily expenses
            </p>

            <div className="expense-summary">

                <p>Total Expenses</p>

                <h3>₹{totalExpense.toLocaleString("en-IN")}</h3>

            </div>

            <div className="expense-form-card">

                <h3>Add New Expense</h3>

                <form onSubmit={addExpense}>

                    <div className="expense-input-group">

                        <label>Amount</label>

                        <input
                            type="number"
                            min="1"
                            placeholder="Enter amount"
                            value={amount}
                            onChange={function (e) {
                                setAmount(e.target.value);
                                setError("");
                            }}
                        />

                    </div>

                    <div className="expense-input-group">

                        <label>Category</label>

                        <select
                            value={category}
                            onChange={function (e) {
                                setCategory(e.target.value);
                            }}
                        >
                            <option value="Food">Food</option>
                            <option value="Petrol">Petrol</option>
                            <option value="Shopping">Shopping</option>
                            <option value="Travel">Travel</option>
                            <option value="Bills">Bills</option>
                            <option value="Other">Other</option>

                        </select>

                    </div>

                    <div className="expense-input-group">

                        <label>Description</label>

                        <input
                            type="text"
                            placeholder="Enter description"
                            value={description}
                            onChange={function (e) {
                                setDescription(e.target.value);
                            }}
                        />

                    </div>

                    <div className="expense-input-group">

                        <label>Expense Date</label>

                        <input
                            type="date"
                            min="1000-01-01"
                            max="9999-12-31"
                            value={expenseDate}
                            onChange={function (e) {
                                setExpenseDate(e.target.value);
                                setError("");
                            }}
                        />

                    </div>

                    {error !== "" && (
                        <p className="expense-error">{error}</p>
                    )}

                    <button
                        type="submit"
                        className="expense-submit"
                    >
                        Add Expense
                    </button>

                </form>

            </div>

            <div className="recurring-section">

                <div className="recurring-heading">

                    <div>

                        <h3>Regular Expenses</h3>

                        <p>Manage your regular payments</p>

                    </div>

                    <span>↻</span>

                </div>

                <div className="recurring-form-card">

                    <h4>Add Regular Payment</h4>

                    <form onSubmit={addRecurringExpense}>

                        <div className="expense-input-group">

                            <label>Payment Name</label>

                            <input
                                type="text"
                                placeholder="Example: House Rent"
                                value={recurringDescription}
                                onChange={function (e) {
                                    setRecurringDescription(e.target.value);
                                    setRecurringError("");
                                }}
                            />

                        </div>

                        <div className="expense-input-group">

                            <label>Amount</label>

                            <input
                                type="number"
                                min="1"
                                placeholder="Enter amount"
                                value={recurringAmount}
                                onChange={function (e) {
                                    setRecurringAmount(e.target.value);
                                }}
                            />

                        </div>

                        <div className="expense-input-group">

                            <label>Category</label>

                            <select
                                value={recurringCategory}
                                onChange={function (e) {
                                    setRecurringCategory(e.target.value);
                                }}
                            >
                                <option value="Bills">Bills</option>
                                <option value="Food">Food</option>
                                <option value="Petrol">Petrol</option>
                                <option value="Shopping">Shopping</option>
                                <option value="Travel">Travel</option>
                                <option value="Other">Other</option>

                            </select>

                        </div>

                        <div className="expense-input-group">

                            <label>Frequency</label>

                            <select
                                value={frequency}
                                onChange={function (e) {
                                    setFrequency(e.target.value);
                                }}
                            >
                                <option value="Weekly">Weekly</option>
                                <option value="Monthly">Monthly</option>

                            </select>

                        </div>

                        <div className="expense-input-group">

                            <label>First Payment Date</label>

                            <input
                                type="date"
                                min="1000-01-01"
                                max="9999-12-31"
                                value={startDate}
                                onChange={function (e) {
                                    setStartDate(e.target.value);
                                    setRecurringError("");
                                }}
                            />

                        </div>

                        {recurringError !== "" && (

                            <p className="expense-error">
                                {recurringError}
                            </p>

                        )}

                        <button
                            type="submit"
                            className="expense-submit"
                        >
                            Add Regular Expense
                        </button>

                    </form>

                </div>

                <div className="recurring-list">

                    <h4>Payment Schedule</h4>

                    {recurringExpenses.length === 0 ? (

                        <p className="no-expenses">
                            No recurring payments added
                        </p>

                    ) : (

                        recurringExpenses.map(function (recurring) {

                            const nextDate =
                                recurring.nextPaymentDate.substring(0, 10);

                            const isDue = nextDate <= todayDate;

                            return (

                                <div
                                    className="recurring-item"
                                    key={recurring._id}
                                >

                                    <div className="recurring-item-details">

                                        <h4>
                                            {recurring.paymentName}
                                        </h4>

                                        <p>
                                            {recurring.category} • {recurring.frequency}
                                        </p>

                                        <p>Next Due: {nextDate}</p>

                                        <span className={
                                            isDue
                                                ? "recurring-due"
                                                : "recurring-upcoming"
                                        }>
                                            {isDue ? "Due" : "Upcoming"}
                                        </span>

                                    </div>

                                    <div className="recurring-item-right">

                                        <h4>
                                            ₹{Number(recurring.amount).toLocaleString("en-IN")}
                                        </h4>

                                        <div className="expense-input-group">

                                            <label>Actual Payment Date</label>

                                            <input
                                                type="date"
                                                min="1000-01-01"
                                                max={todayDate}
                                                value={paymentDates[recurring._id] || ""}
                                                onChange={function (e) {

                                                    const selectedDate = e.target.value;

                                                    setPaymentDates(function (previousDates) {

                                                        return {
                                                            ...previousDates,
                                                            [recurring._id]: selectedDate
                                                        };

                                                    });

                                                    setMessage("");

                                                }}
                                            />

                                        </div>

                                        <button
                                            type="button"
                                            onClick={function () {
                                                markAsPaid(recurring);
                                            }}
                                        >
                                            Mark as Paid
                                        </button>

                                        <button
                                            type="button"
                                            className="recurring-delete"
                                            onClick={function () {
                                                deleteRecurringExpense(recurring._id);
                                            }}
                                        >
                                            Delete
                                        </button>

                                    </div>

                                </div>

                            );

                        })

                    )}

                </div>

            </div>

            {message !== "" && (

                <p className="expense-error">{message}</p>

            )}

            <div className="expense-history">

                <h3>Expense History</h3>

                {props.expenses.length === 0 ? (

                    <p className="no-expenses">
                        No expenses found
                    </p>

                ) : (

                    props.expenses.map(function (expense) {

                        return (

                            <div
                                className="expense-history-item"
                                key={expense._id}
                            >

                                <div className="expense-history-details">

                                    <h4>{expense.category}</h4>

                                    <p>{expense.description}</p>

                                    <span>
                                        {expense.date.substring(0, 10)}
                                    </span>

                                </div>

                                <div className="expense-history-right">

                                    <h4>
                                        ₹{Number(expense.amount).toLocaleString("en-IN")}
                                    </h4>

                                    <button
                                        onClick={function () {
                                            deleteExpense(expense._id);
                                        }}
                                    >
                                        Delete
                                    </button>

                                </div>

                            </div>

                        );

                    })

                )}

            </div>

        </div>

    );

}

export default Expenses;