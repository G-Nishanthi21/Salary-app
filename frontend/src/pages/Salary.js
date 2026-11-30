
import React, { useState, useEffect } from "react";
import "../styles/Salary.css";
import API_URL from "../api";

function Salary() {

    const [salary, setSalary] = useState("");
    const [salaryDate, setSalaryDate] = useState("");
    const [salaryHistory, setSalaryHistory] = useState([]);
    const [message, setMessage] = useState("");

    useEffect(function () {
        getSalaryHistory();
    }, []);

    // CHECK VALID DATE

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

    // GET SALARY HISTORY

    function getSalaryHistory() {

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

        })
        .catch(function () {
            setMessage("Unable to load salary history");
        });

    }

    // ADD SALARY

    function handleSubmit(e) {

        e.preventDefault();

        if (salary === "" || salaryDate === "") {
            setMessage("Please enter salary amount and date");
            return;
        }

        if (Number(salary) <= 0) {
            setMessage("Please enter a valid salary amount");
            return;
        }

        if (!isValidDate(salaryDate)) {
            setMessage("Please select a valid salary date");
            return;
        }

        const token = localStorage.getItem("userToken");

        const salaryData = {
            amount: Number(salary),
            date: salaryDate,
            description: "Monthly Salary"
        };

        fetch(API_URL + "/api/salary/add", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify(salaryData)
        })
        .then(function (response) {
            return response.json();
        })
        .then(function (data) {

            if (data.salary) {

                setSalaryHistory([...salaryHistory, data.salary]);

                setSalary("");
                setSalaryDate("");
                setMessage("Salary added successfully");

            } else {

                setMessage(data.message);

            }

        })
        .catch(function () {
            setMessage("Unable to save salary");
        });

    }

    // TOTAL SALARY

    let totalSalary = 0;

    salaryHistory.forEach(function (item) {
        totalSalary = totalSalary + Number(item.amount);
    });

    return (

        <div className="salary-page">

            <h2>My Salary</h2>

            <p className="salary-subtitle">
                Manage your monthly salary
            </p>

            <div className="salary-card">

                <p>Total Salary Received</p>

                <h2>₹{totalSalary.toLocaleString("en-IN")}</h2>

                <span>Your total salary records</span>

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
                            min="1000-01-01"
                            max="9999-12-31"
                            value={salaryDate}
                            onChange={function (e) {
                                setSalaryDate(e.target.value);
                                setMessage("");
                            }}
                        />

                    </div>

                    <button type="submit" className="salary-submit">
                        Save Salary
                    </button>

                    {message !== "" && (
                        <p>{message}</p>
                    )}

                </form>

            </div>

            <div className="salary-history">

                <h3>Salary History</h3>

                {salaryHistory.length === 0 ? (

                    <p className="no-salary">
                        No salary records added yet
                    </p>

                ) : (

                    salaryHistory.map(function (item) {

                        return (

                            <div className="salary-history-item" key={item._id}>

                                <div>
                                    <h4>Monthly Salary</h4>
                                    <p>{item.date.substring(0, 10)}</p>
                                </div>

                                <h4 className="salary-amount">
                                    + ₹{Number(item.amount).toLocaleString("en-IN")}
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
