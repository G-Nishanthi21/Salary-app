
import React, { useState } from "react";
import "../styles/GroupSavings.css";

function GroupSavings(props) {

    const [groupName, setGroupName] = useState("");
    const [amount, setAmount] = useState("");
    const [frequency, setFrequency] = useState("Weekly");
    const [totalPayments, setTotalPayments] = useState("");
    const [startDate, setStartDate] = useState("");
    const [error, setError] = useState("");

    const groupSavings = props.groupSavings || [];

    function getGroupId(group) {
        return group._id || group.id;
    }

    function getPayments(group) {
        if (group.payments) {
            return group.payments;
        }

        return [];
    }

    function formatDate(date) {

        let year = date.getFullYear();
        let month = String(date.getMonth() + 1).padStart(2, "0");
        let day = String(date.getDate()).padStart(2, "0");

        return year + "-" + month + "-" + day;
    }

    function isValidDate(value) {

        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        let parts = value.split("-");
        let year = Number(parts[0]);
        let month = Number(parts[1]);
        let day = Number(parts[2]);

        if (year < 1000 || year > 9999) {
            return false;
        }

        let date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return false;
        }

        return true;
    }

    function addGroup(event) {

        event.preventDefault();

        if (
            groupName.trim() === "" ||
            amount === "" ||
            totalPayments === "" ||
            startDate === ""
        ) {
            setError("Please fill all details");
            return;
        }

        if (Number(amount) <= 0 || Number(totalPayments) <= 0) {
            setError("Enter valid amount and total payments");
            return;
        }

        if (!isValidDate(startDate)) {
            setError("Please select a valid date");
            return;
        }

        const newGroup = {
            id: Date.now(),
            name: groupName,
            amount: Number(amount),
            frequency: frequency,
            totalPayments: Number(totalPayments),
            paidPayments: 0,
            startDate: startDate,
            nextDueDate: startDate,
            payments: []
        };

        props.setGroupSavings([
            ...groupSavings,
            newGroup
        ]);

        setGroupName("");
        setAmount("");
        setFrequency("Weekly");
        setTotalPayments("");
        setStartDate("");
        setError("");
    }

    function getNextDate(date, type) {

        let parts = date.split("-");
        let year = Number(parts[0]);
        let month = Number(parts[1]) - 1;
        let day = Number(parts[2]);

        let nextDate = new Date(year, month, day);

        if (type === "Weekly") {

            nextDate.setDate(nextDate.getDate() + 7);

        } else {

            let nextMonth = month + 1;
            let nextYear = year;

            if (nextMonth > 11) {
                nextMonth = 0;
                nextYear = nextYear + 1;
            }

            let lastDay = new Date(nextYear, nextMonth + 1, 0).getDate();

            if (day > lastDay) {
                day = lastDay;
            }

            nextDate = new Date(nextYear, nextMonth, day);

        }

        return formatDate(nextDate);
    }

    function markAsPaid(id) {

        let updatedGroups = [];

        groupSavings.forEach(function (group) {

            if (getGroupId(group) === id) {

                if (group.paidPayments < group.totalPayments) {

                    let payment = {
                        id: Date.now(),
                        amount: Number(group.amount),
                        date: formatDate(new Date())
                    };

                    let updatedGroup = {
                        ...group,
                        paidPayments: Number(group.paidPayments) + 1,
                        nextDueDate: getNextDate(
                            group.nextDueDate,
                            group.frequency
                        ),
                        payments: [
                            ...getPayments(group),
                            payment
                        ]
                    };

                    updatedGroups.push(updatedGroup);

                } else {

                    updatedGroups.push(group);

                }

            } else {

                updatedGroups.push(group);

            }

        });

        props.setGroupSavings(updatedGroups);
        setError("");
    }

    function deleteGroup(id) {

        let updatedGroups = [];

        groupSavings.forEach(function (group) {

            if (getGroupId(group) !== id) {
                updatedGroups.push(group);
            }

        });

        props.setGroupSavings(updatedGroups);
        setError("");
    }

    return (

        <div className="group-savings-page">

            <div className="group-savings-header">
                <div>
                    <p className="group-savings-subtitle">
                        MANAGE YOUR SAVINGS
                    </p>

                    <h2>Group Savings</h2>

                    <p>Track your weekly and monthly savings</p>
                </div>
            </div>

            <div className="group-form-card">

                <h3>Create Savings Group</h3>

                <form onSubmit={addGroup}>

                    <div className="group-form-grid">

                        <div className="group-input">

                            <label>Group Name</label>

                            <input
                                type="text"
                                placeholder="Enter group name"
                                value={groupName}
                                onChange={(e) => setGroupName(e.target.value)}
                            />

                        </div>

                        <div className="group-input">

                            <label>Payment Amount (₹)</label>

                            <input
                                type="number"
                                min="1"
                                placeholder="Enter amount"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />

                        </div>

                        <div className="group-input">

                            <label>Payment Frequency</label>

                            <select
                                value={frequency}
                                onChange={(e) => setFrequency(e.target.value)}
                            >
                                <option value="Weekly">Weekly</option>
                                <option value="Monthly">Monthly</option>
                            </select>

                        </div>

                        <div className="group-input">

                            <label>
                                Total {frequency === "Weekly" ? "Weeks" : "Months"}
                            </label>

                            <input
                                type="number"
                                min="1"
                                placeholder="Enter total payments"
                                value={totalPayments}
                                onChange={(e) => setTotalPayments(e.target.value)}
                            />

                        </div>

                        <div className="group-input">

                            <label>First Payment Date</label>

                            <input
                                type="date"
                                min="1000-01-01"
                                max="9999-12-31"
                                value={startDate}
                                onChange={(e) => {
                                    setStartDate(e.target.value);
                                    setError("");
                                }}
                            />

                        </div>

                    </div>

                    {error !== "" && (
                        <p className="loan-error">{error}</p>
                    )}

                    <button type="submit" className="group-add-button">
                        + Create Group
                    </button>

                </form>

            </div>

            <div className="group-list-section">

                <div className="group-list-heading">

                    <h3>My Savings Groups</h3>

                    <span>{groupSavings.length} Groups</span>

                </div>

                {groupSavings.length === 0 ? (

                    <div className="group-empty">

                        <div>₹</div>

                        <h3>No Savings Groups Yet</h3>

                        <p>Create your first savings group to get started.</p>

                    </div>

                ) : (

                    <div className="group-cards">

                        {groupSavings.map(function (group) {

                            let remainingPayments =
                                Number(group.totalPayments) - Number(group.paidPayments || 0);

                            let totalPaid =
                                Number(group.amount) * Number(group.paidPayments || 0);

                            let remainingAmount =
                                Number(group.amount) * remainingPayments;

                            let progress = 0;

                            if (Number(group.totalPayments) > 0) {
                                progress =
                                    (Number(group.paidPayments || 0) /
                                        Number(group.totalPayments)) * 100;
                            }

                            const groupId = getGroupId(group);
                            const payments = getPayments(group);

                            return (

                                <div className="group-card" key={groupId}>

                                    <div className="group-card-top">

                                        <div>
                                            <h3>{group.name}</h3>

                                            <span className="group-frequency">
                                                {group.frequency} Savings
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            className="group-delete-button"
                                            onClick={() => deleteGroup(groupId)}
                                        >
                                            Delete
                                        </button>

                                    </div>

                                    <div className="group-amount">
                                        ₹{Number(group.amount).toLocaleString("en-IN")}

                                        <span>
                                            / {group.frequency === "Weekly" ? "week" : "month"}
                                        </span>
                                    </div>

                                    <div className="group-progress-info">

                                        <span>Payment Progress</span>

                                        <strong>{Math.round(progress)}%</strong>

                                    </div>

                                    <div className="group-progress-bar">

                                        <div
                                            className="group-progress-fill"
                                            style={{ width: progress + "%" }}
                                        ></div>

                                    </div>

                                    <div className="group-stats">

                                        <div>
                                            <span>Paid</span>
                                            <strong>{group.paidPayments || 0}</strong>
                                        </div>

                                        <div>
                                            <span>Remaining</span>
                                            <strong>{remainingPayments}</strong>
                                        </div>

                                        <div>
                                            <span>Total Payments</span>
                                            <strong>{group.totalPayments}</strong>
                                        </div>

                                    </div>

                                    <div className="group-money-details">

                                        <div>
                                            <span>Total Paid</span>

                                            <strong>
                                                ₹{totalPaid.toLocaleString("en-IN")}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Remaining Amount</span>

                                            <strong>
                                                ₹{remainingAmount.toLocaleString("en-IN")}
                                            </strong>
                                        </div>

                                    </div>

                                    {remainingPayments > 0 ? (

                                        <div className="group-due-section">

                                            <p>Next Payment Date</p>

                                            <h4>{group.nextDueDate}</h4>

                                            <button
                                                type="button"
                                                className="group-paid-button"
                                                onClick={() => markAsPaid(groupId)}
                                            >
                                                Mark as Paid
                                            </button>

                                        </div>

                                    ) : (

                                        <div className="group-completed">
                                            Savings Group Completed!
                                        </div>

                                    )}

                                    <div className="group-history">

                                        <h4>Payment History</h4>

                                        {payments.length === 0 ? (

                                            <p>No payments recorded yet</p>

                                        ) : (

                                            payments.map(function (payment) {

                                                const paymentId = payment._id || payment.id;

                                                return (

                                                    <div
                                                        className="group-payment-row"
                                                        key={paymentId}
                                                    >

                                                        <span>{payment.date}</span>

                                                        <strong>
                                                            ₹{Number(payment.amount).toLocaleString("en-IN")}
                                                        </strong>

                                                        <span className="group-paid-status">
                                                            Paid
                                                        </span>

                                                    </div>

                                                );

                                            })

                                        )}

                                    </div>

                                </div>

                            );

                        })}

                    </div>

                )}

            </div>

        </div>

    );

}

export default GroupSavings;
