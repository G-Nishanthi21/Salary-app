import React, { useState, useEffect } from "react";
import "../styles/Expenses.css";
import {
    apiRequest,
    getTodayDate,
    getCurrentMonth,
    isValidDate,
    formatDate,
    formatMonth,
    formatMoney
} from "../utils/helpers";

const ADD_NEW_CATEGORY = "__add_new_category__";

const DEFAULT_CATEGORIES = ["Food", "Petrol", "Shopping", "Travel", "Bills", "Other"];

function Expenses(props) {

    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("Food");
    const [description, setDescription] = useState("");
    const [expenseDate, setExpenseDate] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
    const [showNewCategory, setShowNewCategory] = useState(false);
    const [newCategory, setNewCategory] = useState("");
    const [categoryError, setCategoryError] = useState("");
    const [savingCategory, setSavingCategory] = useState(false);

    const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    const expenses = props.expenses || [];

    useEffect(function () {
        loadExpenses();
        loadCategories();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function loadExpenses() {

        try {

            setLoading(true);

            const data = await apiRequest("/api/expense/all", "GET");

            props.setExpenses(data.expenses || []);
            setMessage("");

        } catch (err) {

            setMessage(err.message || "Unable to load expenses");

        } finally {

            setLoading(false);

        }

    }

    async function loadCategories() {

        try {

            const data = await apiRequest("/api/expense/category/all", "GET");

            if (data.categories && data.categories.length > 0) {
                setCategories(data.categories);
            }

        } catch (err) {

            setMessage("Unable to load custom categories");

        }

    }

    // CATEGORY DROPDOWN

    function handleCategoryChange(e) {

        const value = e.target.value;

        if (value === ADD_NEW_CATEGORY) {

            setShowNewCategory(true);
            setNewCategory("");
            setCategoryError("");

        } else {

            setCategory(value);
            setShowNewCategory(false);
            setCategoryError("");

        }

    }

    async function saveNewCategory() {

        if (savingCategory) {
            return;
        }

        const name = newCategory.trim().replace(/\s+/g, " ");

        if (name === "") {
            setCategoryError("Please enter a category name");
            return;
        }

        if (name.length > 30) {
            setCategoryError("Category name must be 30 characters or less");
            return;
        }

        let exists = false;

        categories.forEach(function (item) {
            if (item.toLowerCase() === name.toLowerCase()) {
                exists = true;
            }
        });

        if (exists) {
            setCategoryError("Category \"" + name + "\" already exists");
            return;
        }

        try {

            setSavingCategory(true);

            const data = await apiRequest("/api/expense/category/add", "POST", { name: name });

            setCategories(function (previous) {
                return [...previous, data.category];
            });

            // Automatically select the new category
            setCategory(data.category);
            setShowNewCategory(false);
            setNewCategory("");
            setCategoryError("");
            setSuccess("Category \"" + data.category + "\" added");

        } catch (err) {

            setCategoryError(err.message);

        } finally {

            setSavingCategory(false);

        }

    }

    function cancelNewCategory() {

        setShowNewCategory(false);
        setNewCategory("");
        setCategoryError("");

    }

    // ADD EXPENSE

    async function addExpense(e) {

        e.preventDefault();

        if (saving) {
            return;
        }

        setSuccess("");

        if (amount === "" || expenseDate === "") {
            setError("Please fill all required fields");
            return;
        }

        if (Number(amount) <= 0) {
            setError("Enter a valid expense amount");
            return;
        }

        if (showNewCategory) {
            setError("Please save or cancel the new category first");
            return;
        }

        if (!isValidDate(expenseDate)) {
            setError("Please select a valid expense date");
            return;
        }

        try {

            setSaving(true);

            const data = await apiRequest("/api/expense/add", "POST", {
                amount: Number(amount),
                category: category,
                description: description,
                date: expenseDate
            });

            props.setExpenses(function (previous) {
                return [data.expense, ...previous];
            });

            // Show the month of the newly added expense
            setSelectedMonth(expenseDate.substring(0, 7));

            setAmount("");
            setDescription("");
            setExpenseDate("");
            setError("");
            setSuccess("Expense added successfully");

        } catch (err) {

            setError(err.message || "Unable to add expense");

        } finally {

            setSaving(false);

        }

    }

    // DELETE EXPENSE

    async function deleteExpense(id) {

        if (!window.confirm("Delete this expense?")) {
            return;
        }

        try {

            await apiRequest("/api/expense/delete/" + id, "DELETE");

            props.setExpenses(function (previous) {

                const updated = [];

                previous.forEach(function (expense) {
                    if (expense._id !== id) {
                        updated.push(expense);
                    }
                });

                return updated;
            });

            setMessage("");
            setSuccess("Expense deleted");

        } catch (err) {

            setMessage(err.message || "Unable to delete expense");

        }

    }

    // MONTH-WISE LIST AND TOTAL (uses the actual expense date)

    const monthExpenses = [];
    let monthTotal = 0;

    expenses.forEach(function (expense) {

        if (expense.date && String(expense.date).substring(0, 7) === selectedMonth) {
            monthExpenses.push(expense);
            monthTotal = monthTotal + Number(expense.amount);
        }

    });

    monthExpenses.sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
    });

    return (

        <div className="expenses-page">

            <h2>Expenses</h2>

            <p className="expenses-subtitle">
                Track your daily expenses month by month
            </p>

            <div className="total-expense-card">

                <div className="expense-summary-top">

                    <p>Expenses in {formatMonth(selectedMonth)}</p>

                    <input
                        type="month"
                        className="expense-month-input"
                        value={selectedMonth}
                        max="9999-12"
                        onChange={function (e) {
                            if (e.target.value !== "") {
                                setSelectedMonth(e.target.value);
                            }
                        }}
                        aria-label="Select month"
                    />

                </div>

                <h2>{formatMoney(monthTotal)}</h2>

                <span>{monthExpenses.length} expense(s) this month</span>

            </div>

            <div className="expense-form-card">

                <h3>Add New Expense</h3>

                <form onSubmit={addExpense}>

                    <div className="expense-input-group">

                        <label>Amount</label>

                        <input
                            type="number"
                            min="1"
                            step="0.01"
                            placeholder="Enter amount"
                            value={amount}
                            onChange={function (e) {
                                setAmount(e.target.value);
                                setError("");
                                setSuccess("");
                            }}
                        />

                    </div>

                    <div className="expense-input-group">

                        <label>Category</label>

                        <select
                            value={showNewCategory ? ADD_NEW_CATEGORY : category}
                            onChange={handleCategoryChange}
                        >

                            {categories.map(function (item) {
                                return (
                                    <option key={item} value={item}>{item}</option>
                                );
                            })}

                            <option value={ADD_NEW_CATEGORY}>+ Add New Category</option>

                        </select>

                    </div>

                    {showNewCategory && (

                        <div className="expense-new-category">

                            <label>New Category Name</label>

                            <div className="expense-new-category-row">

                                <input
                                    type="text"
                                    maxLength="30"
                                    placeholder="Example: Medical, Rent, EMI"
                                    value={newCategory}
                                    autoFocus
                                    onChange={function (e) {
                                        setNewCategory(e.target.value);
                                        setCategoryError("");
                                    }}
                                    onKeyDown={function (e) {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            saveNewCategory();
                                        }
                                    }}
                                />

                                <button
                                    type="button"
                                    className="expense-category-save"
                                    disabled={savingCategory}
                                    onClick={saveNewCategory}
                                >
                                    {savingCategory ? "Saving..." : "Add"}
                                </button>

                                <button
                                    type="button"
                                    className="expense-category-cancel"
                                    onClick={cancelNewCategory}
                                >
                                    Cancel
                                </button>

                            </div>

                            {categoryError !== "" && (
                                <p className="expense-error">{categoryError}</p>
                            )}

                        </div>

                    )}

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
                            min="1900-01-01"
                            max="9999-12-31"
                            value={expenseDate}
                            onChange={function (e) {
                                setExpenseDate(e.target.value);
                                setError("");
                                setSuccess("");
                            }}
                        />

                        <button
                            type="button"
                            className="expense-today-link"
                            onClick={function () {
                                setExpenseDate(getTodayDate());
                            }}
                        >
                            Use today's date
                        </button>

                    </div>

                    {error !== "" && (
                        <p className="expense-error">{error}</p>
                    )}

                    {success !== "" && (
                        <p className="expense-success">{success}</p>
                    )}

                    <button
                        type="submit"
                        className="expense-submit"
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Add Expense"}
                    </button>

                </form>

            </div>

            {message !== "" && (

                <p className="expense-error">{message}</p>

            )}

            <div className="expense-history">

                <h3>Expense History - {formatMonth(selectedMonth)}</h3>

                {loading ? (

                    <p className="no-expenses">Loading expenses...</p>

                ) : monthExpenses.length === 0 ? (

                    <p className="no-expenses">
                        No expenses found for {formatMonth(selectedMonth)}
                    </p>

                ) : (

                    monthExpenses.map(function (expense) {

                        return (

                            <div
                                className="expense-history-item"
                                key={expense._id}
                            >

                                <div className="expense-history-details">

                                    <h4>{expense.category}</h4>

                                    <p>{expense.description}</p>

                                    <span>
                                        {formatDate(expense.date)}
                                    </span>

                                </div>

                                <div className="expense-history-right">

                                    <h4>
                                        {formatMoney(expense.amount)}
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
