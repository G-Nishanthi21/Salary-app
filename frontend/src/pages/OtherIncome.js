
import React, { useState, useEffect } from "react";
import "../styles/OtherIncome.css";
import { apiRequest, getCurrentMonth, formatDate, formatMonth, formatMoney, toDateString } from "../utils/helpers";

function OtherIncome(props) {

    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [incomeDate, setIncomeDate] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [saving, setSaving] = useState(false);

    const otherIncome = props.otherIncome || [];
    const currentMonth = getCurrentMonth();

    useEffect(function () {
        loadIncome();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Income is saved in MongoDB so it is included in monthly reports
    async function loadIncome() {

        try {

            const data = await apiRequest("/api/other-income/all", "GET");

            props.setOtherIncome(data.otherIncome || []);

        } catch (err) {

            setError(err.message || "Unable to load income");

        }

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

    async function addIncome(e) {

        e.preventDefault();

        if (saving) {
            return;
        }

        setSuccess("");

        if (description === "" || amount === "" || incomeDate === "") {
            setError("Please fill all fields");
            return;
        }

        if (Number(amount) <= 0) {
            setError("Amount must be greater than zero");
            return;
        }

        if (!isValidDate(incomeDate)) {
            setError("Please select a valid income date");
            return;
        }

        try {

            setSaving(true);

            const data = await apiRequest("/api/other-income/add", "POST", {
                title: description.trim(),
                category: "Other Income",
                description: description.trim(),
                amount: Number(amount),
                date: incomeDate
            });

            props.setOtherIncome(function (previous) {
                return [data.otherIncome, ...previous];
            });

            setDescription("");
            setAmount("");
            setIncomeDate("");
            setError("");
            setSuccess("Income added successfully");

        } catch (err) {

            setError(err.message || "Unable to add income");

        } finally {

            setSaving(false);

        }

    }

    async function deleteIncome(id) {

        if (!window.confirm("Delete this income?")) {
            return;
        }

        try {

            await apiRequest("/api/other-income/delete/" + id, "DELETE");

            props.setOtherIncome(function (previous) {

                const updatedIncome = [];

                previous.forEach(function (income) {

                    if (income._id !== id && income.id !== id) {
                        updatedIncome.push(income);
                    }

                });

                return updatedIncome;
            });

        } catch (err) {

            setError(err.message || "Unable to delete income");

        }

    }

    let totalIncome = 0;
    let monthIncome = 0;

    otherIncome.forEach(function (income) {

        totalIncome = totalIncome + Number(income.amount);

        if (toDateString(income.date).substring(0, 7) === currentMonth) {
            monthIncome = monthIncome + Number(income.amount);
        }

    });

    const sortedIncome = otherIncome.slice().sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
    });

    return (

        <div className="other-income-page">

            <div className="other-income-heading">
                <h2>Other Income</h2>
                <p>Manage your additional income</p>
            </div>

            <div className="other-income-summary">

                <p>{formatMonth(currentMonth)} Other Income</p>
                <h2>{formatMoney(monthIncome)}</h2>
                <p>All months: {formatMoney(totalIncome)}</p>

            </div>

            <div className="other-income-form">

                <h3>Add Other Income</h3>

                <form onSubmit={addIncome}>

                    <div className="other-income-field">

                        <label>Income Description</label>

                        <input
                            type="text"
                            placeholder="Enter income description"
                            value={description}
                            onChange={function (e) {
                                setDescription(e.target.value);
                                setError("");
                            }}
                        />

                    </div>

                    <div className="other-income-field">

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

                    <div className="other-income-field">

                        <label>Date</label>

                        <input
                            type="date"
                            min="1000-01-01"
                            max="9999-12-31"
                            value={incomeDate}
                            onChange={function (e) {
                                setIncomeDate(e.target.value);
                                setError("");
                            }}
                        />

                    </div>

                    {error !== "" && (
                        <p className="other-income-error">{error}</p>
                    )}

                    {success !== "" && (
                        <p className="other-income-success">{success}</p>
                    )}

                    <button type="submit" disabled={saving}>
                        {saving ? "Saving..." : "Add Income"}
                    </button>

                </form>

            </div>

            <div className="other-income-list">

                <h3>Income History</h3>

                {sortedIncome.length === 0 ? (

                    <p className="no-other-income">
                        No other income added yet.
                    </p>

                ) : (

                    sortedIncome.map(function (income) {

                        const incomeId = income._id || income.id;

                        return (

                            <div
                                className="other-income-item"
                                key={incomeId}
                            >

                                <div>
                                    <h4>{income.title || income.description}</h4>
                                    <p>{formatDate(income.date)}</p>
                                </div>

                                <div className="other-income-actions">

                                    <h4>
                                        + {formatMoney(income.amount)}
                                    </h4>

                                    <button
                                        type="button"
                                        onClick={function () {
                                            deleteIncome(incomeId);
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

export default OtherIncome;
