
import React, { useState } from "react";
import "../styles/OtherIncome.css";

function OtherIncome(props) {

    const [description, setDescription] = useState("");
    const [amount, setAmount] = useState("");
    const [incomeDate, setIncomeDate] = useState("");
    const [error, setError] = useState("");

    const otherIncome = props.otherIncome || [];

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

    function addIncome(e) {

        e.preventDefault();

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

        const newIncome = {
            id: Date.now(),
            description: description,
            amount: Number(amount),
            date: incomeDate
        };

        props.setOtherIncome([
            ...otherIncome,
            newIncome
        ]);

        setDescription("");
        setAmount("");
        setIncomeDate("");
        setError("");

    }

    function deleteIncome(id) {

        const updatedIncome = [];

        otherIncome.forEach(function (income) {

            if (income._id !== id && income.id !== id) {
                updatedIncome.push(income);
            }

        });

        props.setOtherIncome(updatedIncome);

    }

    let totalIncome = 0;

    otherIncome.forEach(function (income) {

        totalIncome = totalIncome + Number(income.amount);

    });

    return (

        <div className="other-income-page">

            <div className="other-income-heading">
                <h2>Other Income</h2>
                <p>Manage your additional income</p>
            </div>

            <div className="other-income-summary">

                <p>Total Other Income</p>
                <h2>₹{totalIncome.toLocaleString("en-IN")}</h2>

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

                    <button type="submit">
                        Add Income
                    </button>

                </form>

            </div>

            <div className="other-income-list">

                <h3>Income History</h3>

                {otherIncome.length === 0 ? (

                    <p className="no-other-income">
                        No other income added yet.
                    </p>

                ) : (

                    otherIncome.map(function (income) {

                        const incomeId = income._id || income.id;

                        return (

                            <div
                                className="other-income-item"
                                key={incomeId}
                            >

                                <div>
                                    <h4>{income.description}</h4>
                                    <p>{income.date.substring(0, 10)}</p>
                                </div>

                                <div className="other-income-actions">

                                    <h4>
                                        + ₹{Number(income.amount).toLocaleString("en-IN")}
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
