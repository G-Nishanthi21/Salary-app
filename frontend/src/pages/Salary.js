
import React, { useState, useEffect } from "react";
import "../styles/Salary.css";
import {
    apiRequest,
    getCurrentMonth,
    isValidDate,
    formatDate,
    formatMonth,
    formatMoney,
    toDateString
} from "../utils/helpers";

function Salary() {

    const [salary, setSalary] = useState("");
    const [salaryDate, setSalaryDate] = useState("");
    const [salaryMonth, setSalaryMonth] = useState("");
    const [salaryHistory, setSalaryHistory] = useState([]);
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [saving, setSaving] = useState(false);

    const currentMonth = getCurrentMonth();

    useEffect(function () {
        getSalaryHistory();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function showMessage(text, error) {
        setMessage(text);
        setIsError(error);
    }

    // Salary month = selected month, otherwise the month of the credit date
    function getSalaryMonth(item) {

        if (item.salaryMonth) {
            return item.salaryMonth;
        }

        return toDateString(item.date).substring(0, 7);
    }

    // GET SALARY HISTORY

    async function getSalaryHistory() {

        try {

            const data = await apiRequest("/api/salary/all", "GET");

            setSalaryHistory(data.salaries || []);

        } catch (err) {

            showMessage("Unable to load salary history", true);

        }

    }

    // ADD SALARY

    async function handleSubmit(e) {

        e.preventDefault();

        if (saving) {
            return;
        }

        if (salary === "" || salaryDate === "") {
            showMessage("Please enter salary amount and date", true);
            return;
        }

        if (Number(salary) <= 0) {
            showMessage("Please enter a valid salary amount", true);
            return;
        }

        if (!isValidDate(salaryDate)) {
            showMessage("Please select a valid salary date", true);
            return;
        }

        if (salaryMonth !== "" && !/^\d{4}-\d{2}$/.test(salaryMonth)) {
            showMessage("Please select a valid salary month", true);
            return;
        }

        const salaryData = {
            amount: Number(salary),
            date: salaryDate,
            description: "Monthly Salary"
        };

        if (salaryMonth !== "") {
            salaryData.salaryMonth = salaryMonth;
        }

        try {

            setSaving(true);

            const data = await apiRequest("/api/salary/add", "POST", salaryData);

            setSalaryHistory(function (previous) {
                return [data.salary, ...previous];
            });

            setSalary("");
            setSalaryDate("");
            setSalaryMonth("");
            showMessage("Salary added successfully", false);

        } catch (err) {

            showMessage(err.message || "Unable to save salary", true);

        } finally {

            setSaving(false);

        }

    }

    // TOTALS

    let totalSalary = 0;
    let currentMonthSalary = 0;

    salaryHistory.forEach(function (item) {

        totalSalary = totalSalary + Number(item.amount);

        if (getSalaryMonth(item) === currentMonth) {
            currentMonthSalary = currentMonthSalary + Number(item.amount);
        }

    });

    const sortedHistory = salaryHistory.slice().sort(function (a, b) {

        const monthA = getSalaryMonth(a);
        const monthB = getSalaryMonth(b);

        if (monthA !== monthB) {
            return monthA < monthB ? 1 : -1;
        }

        return new Date(b.date) - new Date(a.date);
    });

    let previewMonth = salaryMonth;

    if (previewMonth === "" && isValidDate(salaryDate)) {
        previewMonth = salaryDate.substring(0, 7);
    }

    return (

        <div className="salary-page">

            <h2>My Salary</h2>

            <p className="salary-subtitle">
                Manage your monthly salary
            </p>

            <div className="salary-card">

                <p>{formatMonth(currentMonth)} Salary</p>

                <h2>{formatMoney(currentMonthSalary)}</h2>

                {currentMonthSalary === 0 && (
                    <span className="salary-not-credited">
                        Salary for {formatMonth(currentMonth)} has not been credited yet.
                    </span>
                )}

                <span>Total salary received (all months): {formatMoney(totalSalary)}</span>

            </div>

            <div className="salary-form-card">

                <h3>Add Salary</h3>

                <form onSubmit={handleSubmit}>

                    <div className="salary-input-group">

                        <label>Salary Amount</label>

                        <input
                            type="number"
                            min="1"
                            placeholder="Enter salary amount"
                            value={salary}
                            onChange={function (e) {
                                setSalary(e.target.value);
                                setMessage("");
                            }}
                        />

                    </div>

                    <div className="salary-input-group">

                        <label>Salary Received Date</label>

                        <input
                            type="date"
                            min="1900-01-01"
                            max="9999-12-31"
                            value={salaryDate}
                            onChange={function (e) {
                                setSalaryDate(e.target.value);
                                setMessage("");
                            }}
                        />

                    </div>

                    <div className="salary-input-group">

                        <label>Salary Month (optional)</label>

                        <input
                            type="month"
                            max="9999-12"
                            value={salaryMonth}
                            onChange={function (e) {
                                setSalaryMonth(e.target.value);
                                setMessage("");
                            }}
                        />

                        <small className="salary-help">
                            {previewMonth !== ""
                                ? "This salary will be counted in " + formatMonth(previewMonth) + "."
                                : "Leave empty to use the month of the received date. Example: November salary credited on 30 October - select November."}
                        </small>

                    </div>

                    <button type="submit" className="salary-submit" disabled={saving}>
                        {saving ? "Saving..." : "Save Salary"}
                    </button>

                    {message !== "" && (
                        <p className={isError ? "salary-message-error" : "salary-message-success"}>{message}</p>
                    )}

                </form>

            </div>

            <div className="salary-history">

                <h3>Salary History</h3>

                {sortedHistory.length === 0 ? (

                    <p className="no-salary">
                        No salary records added yet
                    </p>

                ) : (

                    sortedHistory.map(function (item) {

                        return (

                            <div className="salary-history-item" key={item._id}>

                                <div>
                                    <h4>{formatMonth(getSalaryMonth(item))} Salary</h4>
                                    <p>Received on {formatDate(item.date)}</p>
                                </div>

                                <h4 className="salary-amount">
                                    + {formatMoney(item.amount)}
                                </h4>

                            </div>

                        );

                    })

                )}

            </div>

        </div>

    );

}

export default Salary;
