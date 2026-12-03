
import React, { useState, useEffect } from "react";
import "../styles/GroupSavings.css";
import {
    apiRequest,
    getTodayDate,
    isValidDate,
    formatDate,
    formatMoney,
    toDateString,
    refreshNotifications
} from "../utils/helpers";

function GroupSavings(props) {

    const [groupName, setGroupName] = useState("");
    const [amount, setAmount] = useState("");
    const [frequency, setFrequency] = useState("Weekly");
    const [totalPayments, setTotalPayments] = useState("");
    const [startDate, setStartDate] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Actual payment date selected for each group: { groupId: "YYYY-MM-DD" }
    const [paymentDates, setPaymentDates] = useState({});
    const [cardMessages, setCardMessages] = useState({});

    // Editing an existing payment date
    const [editPaymentId, setEditPaymentId] = useState("");
    const [editDate, setEditDate] = useState("");

    const groupSavings = props.groupSavings || [];
    const todayDate = getTodayDate();

    useEffect(function () {
        loadGroups();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function getGroupId(group) {
        return group._id || group.id;
    }

    async function loadGroups() {

        try {

            setLoading(true);

            const data = await apiRequest("/api/group-savings/all", "GET");

            props.setGroupSavings(data.groupSavings || []);
            setError("");

        } catch (err) {

            setError(err.message || "Unable to load savings groups");

        } finally {

            setLoading(false);

        }

    }

    function setCardMessage(groupId, text, isError) {

        setCardMessages(function (previous) {
            return {
                ...previous,
                [groupId]: { text: text, isError: isError }
            };
        });

    }

    // CREATE GROUP

    async function addGroup(event) {

        event.preventDefault();

        if (saving) {
            return;
        }

        setSuccess("");

        if (
            groupName.trim() === "" ||
            amount === "" ||
            totalPayments === "" ||
            startDate === ""
        ) {
            setError("Please fill all details");
            return;
        }

        if (Number(amount) <= 0 || Number(totalPayments) <= 0 || !Number.isInteger(Number(totalPayments))) {
            setError("Enter valid amount and total payments");
            return;
        }

        if (!isValidDate(startDate)) {
            setError("Please select a valid date");
            return;
        }

        try {

            setSaving(true);

            await apiRequest("/api/group-savings/add", "POST", {
                groupName: groupName.trim(),
                paymentAmount: Number(amount),
                totalAmount: Number(amount) * Number(totalPayments),
                frequency: frequency,
                totalPayments: Number(totalPayments),
                startDate: startDate,
                nextPaymentDate: startDate
            });

            await loadGroups();

            setGroupName("");
            setAmount("");
            setFrequency("Weekly");
            setTotalPayments("");
            setStartDate("");
            setError("");
            setSuccess("Savings group created successfully");
            refreshNotifications();

        } catch (err) {

            setError(err.message);

        } finally {

            setSaving(false);

        }

    }

    // MARK AS PAID WITH THE ACTUAL PAYMENT DATE

    async function markAsPaid(group) {

        const groupId = getGroupId(group);
        const paidDate = paymentDates[groupId] || "";

        if (saving) {
            return;
        }

        if (paidDate === "" || !isValidDate(paidDate)) {
            setCardMessage(groupId, "Please select the actual payment date", true);
            return;
        }

        if (paidDate > todayDate) {
            setCardMessage(groupId, "Payment date cannot be a future date", true);
            return;
        }

        try {

            setSaving(true);

            await apiRequest("/api/group-savings/payment/add", "POST", {
                groupSavingsId: groupId,
                amount: Number(group.paymentAmount),
                paymentDate: paidDate
            });

            setPaymentDates(function (previous) {
                const updated = { ...previous };
                delete updated[groupId];
                return updated;
            });

            await loadGroups();

            setCardMessage(groupId, "Payment of " + formatDate(paidDate) + " recorded", false);
            refreshNotifications();

        } catch (err) {

            setCardMessage(groupId, err.message, true);

        } finally {

            setSaving(false);

        }

    }

    // EDIT PAYMENT DATE

    function startEdit(payment) {

        setEditPaymentId(payment._id);
        setEditDate(toDateString(payment.paymentDate));

    }

    function cancelEdit() {

        setEditPaymentId("");
        setEditDate("");

    }

    async function saveEdit(groupId) {

        if (saving) {
            return;
        }

        if (!isValidDate(editDate)) {
            setCardMessage(groupId, "Please select a valid payment date", true);
            return;
        }

        if (editDate > todayDate) {
            setCardMessage(groupId, "Payment date cannot be a future date", true);
            return;
        }

        try {

            setSaving(true);

            await apiRequest("/api/group-savings/payment/edit/" + editPaymentId, "PUT", {
                paymentDate: editDate
            });

            await loadGroups();

            cancelEdit();
            setCardMessage(groupId, "Payment date updated", false);

        } catch (err) {

            setCardMessage(groupId, err.message, true);

        } finally {

            setSaving(false);

        }

    }

    // DELETE GROUP

    async function deleteGroup(id) {

        if (!window.confirm("Delete this savings group and its payment history?")) {
            return;
        }

        try {

            await apiRequest("/api/group-savings/delete/" + id, "DELETE");

            props.setGroupSavings(function (previous) {

                const updated = [];

                previous.forEach(function (group) {
                    if (getGroupId(group) !== id) {
                        updated.push(group);
                    }
                });

                return updated;
            });

            setSuccess("Savings group deleted");
            refreshNotifications();

        } catch (err) {

            setError(err.message);

        }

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
                                min="1900-01-01"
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
                        <p className="loan-error group-error">{error}</p>
                    )}

                    {success !== "" && (
                        <p className="group-success">{success}</p>
                    )}

                    <button type="submit" className="group-add-button" disabled={saving}>
                        {saving ? "Please wait..." : "+ Create Group"}
                    </button>

                </form>

            </div>

            <div className="group-list-section">

                <div className="group-list-heading">

                    <h3>My Savings Groups</h3>

                    <span>{groupSavings.length} Groups</span>

                </div>

                {loading ? (

                    <div className="group-empty">
                        <p>Loading savings groups...</p>
                    </div>

                ) : groupSavings.length === 0 ? (

                    <div className="group-empty">

                        <div>₹</div>

                        <h3>No Savings Groups Yet</h3>

                        <p>Create your first savings group to get started.</p>

                    </div>

                ) : (

                    <div className="group-cards">

                        {groupSavings.map(function (group) {

                            const groupId = getGroupId(group);
                            const paymentAmount = Number(group.paymentAmount || 0);
                            const paidPayments = Number(group.paidPayments || 0);
                            const remainingPayments = Number(group.remainingPayments || 0);
                            const totalPaid = paymentAmount * paidPayments;
                            const remainingAmount = paymentAmount * remainingPayments;

                            let progress = 0;

                            if (Number(group.totalPayments) > 0) {
                                progress = (paidPayments / Number(group.totalPayments)) * 100;
                            }

                            const payments = group.payments || [];
                            const cardMessage = cardMessages[groupId];

                            return (

                                <div className="group-card" key={groupId}>

                                    <div className="group-card-top">

                                        <div>
                                            <h3>{group.groupName}</h3>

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
                                        {formatMoney(paymentAmount)}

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
                                            <strong>{paidPayments}</strong>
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
                                                {formatMoney(totalPaid)}
                                            </strong>
                                        </div>

                                        <div>
                                            <span>Remaining Amount</span>

                                            <strong>
                                                {formatMoney(remainingAmount)}
                                            </strong>
                                        </div>

                                    </div>

                                    {remainingPayments > 0 ? (

                                        <div className="group-due-section">

                                            <p>Next Payment Date</p>

                                            <h4>{formatDate(group.nextPaymentDate)}</h4>

                                            <div className="group-input group-paid-date">

                                                <label>Actual Payment Date</label>

                                                <input
                                                    type="date"
                                                    min="1900-01-01"
                                                    max={todayDate}
                                                    value={paymentDates[groupId] || ""}
                                                    onChange={function (e) {

                                                        const value = e.target.value;

                                                        setPaymentDates(function (previous) {
                                                            return {
                                                                ...previous,
                                                                [groupId]: value
                                                            };
                                                        });

                                                        setCardMessage(groupId, "", false);
                                                    }}
                                                />

                                            </div>

                                            <button
                                                type="button"
                                                className="group-paid-button"
                                                disabled={saving}
                                                onClick={() => markAsPaid(group)}
                                            >
                                                Mark as Paid
                                            </button>

                                        </div>

                                    ) : (

                                        <div className="group-completed">
                                            Savings Group Completed!
                                        </div>

                                    )}

                                    {cardMessage && cardMessage.text !== "" && (
                                        <p className={cardMessage.isError ? "loan-error group-error" : "group-success"}>
                                            {cardMessage.text}
                                        </p>
                                    )}

                                    <div className="group-history">

                                        <h4>Payment History</h4>

                                        {payments.length === 0 ? (

                                            <p>No payments recorded yet</p>

                                        ) : (

                                            payments.map(function (payment) {

                                                const paymentId = payment._id;

                                                if (editPaymentId === paymentId) {

                                                    return (

                                                        <div className="group-payment-row group-payment-edit" key={paymentId}>

                                                            <input
                                                                type="date"
                                                                min="1900-01-01"
                                                                max={todayDate}
                                                                value={editDate}
                                                                onChange={(e) => setEditDate(e.target.value)}
                                                            />

                                                            <button
                                                                type="button"
                                                                className="group-edit-save"
                                                                disabled={saving}
                                                                onClick={() => saveEdit(groupId)}
                                                            >
                                                                Save
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="group-edit-cancel"
                                                                onClick={cancelEdit}
                                                            >
                                                                Cancel
                                                            </button>

                                                        </div>

                                                    );

                                                }

                                                return (

                                                    <div
                                                        className="group-payment-row"
                                                        key={paymentId}
                                                    >

                                                        <span>
                                                            {formatDate(payment.paymentDate)}
                                                            {payment.dueDate && (
                                                                <small className="group-due-note">
                                                                    For due date {formatDate(payment.dueDate)}
                                                                </small>
                                                            )}
                                                        </span>

                                                        <strong>
                                                            {formatMoney(payment.amount)}
                                                        </strong>

                                                        <span className="group-paid-status">
                                                            Paid
                                                        </span>

                                                        <button
                                                            type="button"
                                                            className="group-edit-link"
                                                            onClick={() => startEdit(payment)}
                                                        >
                                                            Edit Date
                                                        </button>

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
