import React, { useState, useEffect } from "react";
import { Trash2 } from "lucide-react";
import "../styles/Expenses.css";
import {
    apiRequest,
    getTodayDate,
    getCurrentMonth,
    isValidDate,
    formatDate,
    formatMonth,
    formatMoney,
    toDateString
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

    // Custom categories created by the user (these can be deleted)
    const [customCategories, setCustomCategories] = useState([]);
    const [showManage, setShowManage] = useState(false);
    const [manageMessage, setManageMessage] = useState("");
    const [deletingCategory, setDeletingCategory] = useState("");

    // Income and balance of the selected month (from the server)
    const [monthIncome, setMonthIncome] = useState(0);
    const [monthBalance, setMonthBalance] = useState(0);
    const [summaryRefresh, setSummaryRefresh] = useState(0);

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

    // Loads the selected month's income and balance (income - expenses of that month only)
    useEffect(function () {

        let active = true;

        async function loadMonthSummary() {

            try {

                const data = await apiRequest("/api/dashboard/summary?month=" + selectedMonth, "GET");

                if (active) {
                    setMonthIncome(Number(data.currentMonthIncome || 0));
                    setMonthBalance(Number(data.currentMonthBalance || 0));
                }

            } catch (err) {

                if (active) {
                    setMonthIncome(0);
                    setMonthBalance(0);
                }

            }

        }

        loadMonthSummary();

        return function () {
            active = false;
        };

    }, [selectedMonth, summaryRefresh]);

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

            setCustomCategories(data.customCategories || []);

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

            setCustomCategories(function (previous) {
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

    // DELETE A CUSTOM CATEGORY
    // Old expenses keep their category name - only the dropdown option is removed.

    async function deleteCategory(name) {

        if (deletingCategory !== "") {
            return;
        }

        const confirmed = window.confirm(
            "Delete the category \"" + name + "\"?\n\n" +
            "Your existing " + name + " expenses will not be deleted and will keep this category name."
        );

        if (!confirmed) {
            return;
        }

        try {

            setDeletingCategory(name);

            await apiRequest("/api/expense/category/delete/" + encodeURIComponent(name), "DELETE");

            setCategories(function (previous) {

                const updated = [];

                previous.forEach(function (item) {
                    if (item !== name) {
                        updated.push(item);
                    }
                });

                return updated;
            });

            setCustomCategories(function (previous) {

                const updated = [];

                previous.forEach(function (item) {
                    if (item !== name) {
                        updated.push(item);
                    }
                });

                return updated;
            });

            // If the deleted category was selected, go back to a default category
            if (category === name) {
                setCategory("Food");
            }

            setManageMessage("Category \"" + name + "\" deleted");

        } catch (err) {

            setManageMessage(err.message || "Unable to delete category");

        } finally {

            setDeletingCategory("");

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
            setSummaryRefresh(function (value) {
                return value + 1;
            });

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
            setSummaryRefresh(function (value) {
                return value + 1;
            });

        } catch (err) {

            setMessage(err.message || "Unable to delete expense");

        }

    }

    // MONTH-WISE LIST AND TOTAL (uses the actual expense date)

    const monthExpenses = [];
    let monthTotal = 0;

    expenses.forEach(function (expense) {

        if (expense.date && toDateString(expense.date).substring(0, 7) === selectedMonth) {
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

                <span>{monthExpenses.length} expense(s) in {formatMonth(selectedMonth)}</span>

                <div className="expense-month-balance">

                    <div>
                        <span>Income</span>
                        <strong>{formatMoney(monthIncome)}</strong>
                    </div>

                    <div>
                        <span>Month Balance</span>
                        <strong>{formatMoney(monthBalance)}</strong>
                    </div>

                </div>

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

                        <div className="expense-category-label">

                            <label>Category</label>

                            <button
                                type="button"
                                className="expense-manage-link"
                                onClick={function () {
                                    setShowManage(!showManage);
                                    setManageMessage("");
                                }}
                            >
                                {showManage ? "Close" : "Manage Categories"}
                            </button>

                        </div>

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

                    {showManage && (

                        <div className="expense-manage-panel">

                            <h4>My Categories</h4>

                            <p className="expense-manage-help">
                                Default categories (Food, Petrol, Shopping, Travel, Bills, Other) cannot be deleted.
                                Deleting a category does not delete your past expenses.
                            </p>

                            {customCategories.length === 0 ? (

                                <p className="expense-manage-empty">
                                    You have not created any custom categories yet.
                                </p>

                            ) : (

                                customCategories.map(function (item) {

                                    return (

                                        <div className="expense-manage-item" key={item}>

                                            <span>{item}</span>

                                            <button
                                                type="button"
                                                className="expense-manage-delete"
                                                title={"Delete " + item}
                                                aria-label={"Delete " + item}
                                                disabled={deletingCategory !== ""}
                                                onClick={function () {
                                                    deleteCategory(item);
                                                }}
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                        </div>

                                    );

                                })

                            )}

                            {manageMessage !== "" && (
                                <p className="expense-success">{manageMessage}</p>
                            )}

                        </div>

                    )}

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
