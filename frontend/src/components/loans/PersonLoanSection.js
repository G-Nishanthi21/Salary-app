import React, { useState } from "react";
import {
    apiRequest,
    getTodayDate,
    isValidDate,
    formatDate,
    formatMoney,
    toDateString,
    refreshNotifications
} from "../../utils/helpers";

// Labels for "Money Lent" and "Money Borrowed" sections
const LABELS = {
    Lent: {
        title: "Money Lent",
        subtitle: "Money you have given to other people",
        formTitle: "Add Money Lent",
        amount: "Lent Amount",
        date: "Lent Date",
        dueDate: "Expected Return Date",
        paid: "Received Amount",
        paidShort: "Received",
        partial: "Partially Received",
        completed: "Fully Received",
        paymentLabel: "Amount Received",
        paymentButton: "Record Received Amount",
        emptyText: "No money lent records found",
        totalText: "Pending to receive"
    },
    Borrowed: {
        title: "Money Borrowed",
        subtitle: "Money you have borrowed from other people",
        formTitle: "Add Money Borrowed",
        amount: "Borrowed Amount",
        date: "Borrowed Date",
        dueDate: "Repayment Due Date",
        paid: "Paid Amount",
        paidShort: "Paid",
        partial: "Partially Paid",
        completed: "Fully Repaid",
        paymentLabel: "Amount Repaid",
        paymentButton: "Record Repayment",
        emptyText: "No money borrowed records found",
        totalText: "Pending to repay"
    }
};

function formatLoan(loan) {

    return {
        ...loan,
        id: loan._id,
        person: loan.personName,
        type: loan.loanType,
        paidAmount: Number(loan.paidAmount || 0),
        paymentHistory: loan.paymentHistory || []
    };

}

function PersonLoanSection(props) {

    const loanType = props.loanType;
    const labels = LABELS[loanType];
    const todayDate = getTodayDate();

    const [personName, setPersonName] = useState("");
    const [amount, setAmount] = useState("");
    const [loanDate, setLoanDate] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [description, setDescription] = useState("");

    const [formError, setFormError] = useState("");
    const [formSuccess, setFormSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    // Repayment form values for each record: { loanId: { amount, date, description } }
    const [paymentForms, setPaymentForms] = useState({});
    const [cardMessages, setCardMessages] = useState({});

    const [editPaymentId, setEditPaymentId] = useState("");
    const [editAmount, setEditAmount] = useState("");
    const [editDate, setEditDate] = useState("");

    const loans = [];

    (props.loans || []).forEach(function (loan) {
        if ((loan.loanType || loan.type) === loanType) {
            loans.push(loan);
        }
    });

    loans.sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
    });

    function getLoanId(loan) {
        return loan._id || loan.id;
    }

    function getPending(loan) {

        const pending = Number(loan.amount) - Number(loan.paidAmount || 0);

        if (pending < 0) {
            return 0;
        }

        return Math.round(pending * 100) / 100;
    }

    function getStatus(loan) {

        const paid = Number(loan.paidAmount || 0);

        if (getPending(loan) <= 0) {
            return { text: labels.completed, className: "loan-status-completed" };
        }

        const due = toDateString(loan.dueDate);

        if (due !== "" && due < todayDate) {
            return { text: "Overdue", className: "loan-status-overdue" };
        }

        if (paid > 0) {
            return { text: labels.partial, className: "loan-status-partial" };
        }

        return { text: "Pending", className: "loan-status-pending" };
    }

    function setCardMessage(loanId, text, isError) {

        setCardMessages(function (previous) {
            return {
                ...previous,
                [loanId]: { text: text, isError: isError }
            };
        });

    }

    function updatePaymentForm(loanId, field, value) {

        setPaymentForms(function (previous) {

            const current = previous[loanId] || { amount: "", date: "", description: "" };

            return {
                ...previous,
                [loanId]: {
                    ...current,
                    [field]: value
                }
            };
        });

        setCardMessage(loanId, "", false);
    }

    function updateLoanState(updatedLoan) {

        const formatted = formatLoan(updatedLoan);

        props.setLoans(function (previous) {

            return previous.map(function (loan) {

                if (getLoanId(loan) === getLoanId(formatted)) {
                    return formatted;
                }

                return loan;
            });
        });

    }

    // ADD RECORD

    async function addLoan(e) {

        e.preventDefault();

        if (loading) {
            return;
        }

        setFormSuccess("");

        if (personName.trim() === "" || amount === "" || loanDate === "") {
            setFormError("Please fill Person Name, " + labels.amount + " and " + labels.date);
            return;
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            setFormError("Enter a valid amount");
            return;
        }

        if (!isValidDate(loanDate)) {
            setFormError("Please select a valid " + labels.date.toLowerCase());
            return;
        }

        if (dueDate !== "" && !isValidDate(dueDate)) {
            setFormError("Please select a valid " + labels.dueDate.toLowerCase());
            return;
        }

        if (dueDate !== "" && dueDate < loanDate) {
            setFormError(labels.dueDate + " cannot be before the " + labels.date.toLowerCase());
            return;
        }

        try {

            setLoading(true);
            setFormError("");

            const newLoan = {
                personName: personName.trim(),
                loanType: loanType,
                amount: Number(amount),
                date: loanDate,
                description: description
            };

            if (dueDate !== "") {
                newLoan.dueDate = dueDate;
            }

            const data = await apiRequest("/api/loan/add", "POST", newLoan);

            props.setLoans(function (previous) {
                return [...previous, formatLoan(data.loan)];
            });

            setPersonName("");
            setAmount("");
            setLoanDate("");
            setDueDate("");
            setDescription("");
            setFormSuccess(labels.title + " record added successfully");
            refreshNotifications();

        } catch (err) {

            setFormError(err.message);

        } finally {

            setLoading(false);

        }

    }

    // ADD PARTIAL / FULL REPAYMENT

    async function addPayment(loan) {

        const loanId = getLoanId(loan);
        const form = paymentForms[loanId] || { amount: "", date: "", description: "" };

        if (loading) {
            return;
        }

        if (form.amount === "" || !Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
            setCardMessage(loanId, "Enter a valid amount", true);
            return;
        }

        if (Number(form.amount) > getPending(loan)) {
            setCardMessage(loanId, "Amount cannot be more than the pending amount (" + formatMoney(getPending(loan)) + ")", true);
            return;
        }

        if (form.date === "" || !isValidDate(form.date)) {
            setCardMessage(loanId, "Please select the actual payment date", true);
            return;
        }

        if (form.date > todayDate) {
            setCardMessage(loanId, "Payment date cannot be a future date", true);
            return;
        }

        if (form.date < toDateString(loan.date)) {
            setCardMessage(loanId, "Payment date cannot be before the " + labels.date.toLowerCase(), true);
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan/payment/" + loanId, "POST", {
                amount: Number(form.amount),
                date: form.date,
                description: form.description
            });

            updateLoanState(data.loan);

            setPaymentForms(function (previous) {
                const updated = { ...previous };
                delete updated[loanId];
                return updated;
            });

            setCardMessage(loanId, "Payment recorded successfully", false);
            refreshNotifications();

        } catch (err) {

            setCardMessage(loanId, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    // EDIT REPAYMENT

    function startEdit(payment) {

        setEditPaymentId(payment._id);
        setEditAmount(payment.amount);
        setEditDate(toDateString(payment.date));

    }

    function cancelEdit() {

        setEditPaymentId("");
        setEditAmount("");
        setEditDate("");

    }

    async function saveEdit(loan) {

        const loanId = getLoanId(loan);

        if (loading) {
            return;
        }

        if (editAmount === "" || !Number.isFinite(Number(editAmount)) || Number(editAmount) <= 0) {
            setCardMessage(loanId, "Enter a valid amount", true);
            return;
        }

        if (!isValidDate(editDate)) {
            setCardMessage(loanId, "Please select a valid payment date", true);
            return;
        }

        if (editDate > todayDate) {
            setCardMessage(loanId, "Payment date cannot be a future date", true);
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan/payment/" + loanId + "/" + editPaymentId, "PUT", {
                amount: Number(editAmount),
                date: editDate
            });

            updateLoanState(data.loan);
            cancelEdit();
            setCardMessage(loanId, "Payment updated successfully", false);

        } catch (err) {

            setCardMessage(loanId, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    async function deletePayment(loan, paymentId) {

        const loanId = getLoanId(loan);

        if (loading || !window.confirm("Delete this payment?")) {
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan/payment/" + loanId + "/" + paymentId, "DELETE");

            updateLoanState(data.loan);

            if (editPaymentId === paymentId) {
                cancelEdit();
            }

            setCardMessage(loanId, "Payment deleted", false);

        } catch (err) {

            setCardMessage(loanId, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    async function deleteLoan(loan) {

        const loanId = getLoanId(loan);

        if (loading || !window.confirm("Delete this record and its repayment history?")) {
            return;
        }

        try {

            setLoading(true);

            await apiRequest("/api/loan/delete/" + loanId, "DELETE");

            props.setLoans(function (previous) {

                const updated = [];

                previous.forEach(function (item) {
                    if (getLoanId(item) !== loanId) {
                        updated.push(item);
                    }
                });

                return updated;
            });

            refreshNotifications();

        } catch (err) {

            setCardMessage(loanId, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    let totalAmount = 0;
    let totalPaid = 0;
    let totalPending = 0;

    loans.forEach(function (loan) {
        totalAmount = totalAmount + Number(loan.amount);
        totalPaid = totalPaid + Number(loan.paidAmount || 0);
        totalPending = totalPending + getPending(loan);
    });

    return (

        <div className="loan-section">

            <div className="loan-summary loan-summary-three">

                <div className="loan-summary-card lent-card">
                    <p>Total {labels.amount}</p>
                    <h3>{formatMoney(totalAmount)}</h3>
                </div>

                <div className="loan-summary-card borrowed-card">
                    <p>Total {labels.paid}</p>
                    <h3>{formatMoney(totalPaid)}</h3>
                </div>

                <div className="loan-summary-card loan-summary-highlight">
                    <p>{labels.totalText}</p>
                    <h3>{formatMoney(totalPending)}</h3>
                </div>

            </div>

            <div className="loan-form-card">

                <h3>{labels.formTitle}</h3>

                <form onSubmit={addLoan}>

                    <div className="loan-form-grid">

                        <div className="loan-input-group">

                            <label>Person Name</label>

                            <input
                                type="text"
                                value={personName}
                                onChange={(e) => setPersonName(e.target.value)}
                                placeholder="Enter person name"
                            />

                        </div>

                        <div className="loan-input-group">

                            <label>{labels.amount}</label>

                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="Enter amount"
                            />

                        </div>

                        <div className="loan-input-group">

                            <label>{labels.date}</label>

                            <input
                                type="date"
                                min="1900-01-01"
                                max="9999-12-31"
                                value={loanDate}
                                onChange={(e) => {
                                    setLoanDate(e.target.value);
                                    setFormError("");
                                }}
                            />

                        </div>

                        <div className="loan-input-group">

                            <label>{labels.dueDate} (optional)</label>

                            <input
                                type="date"
                                min={loanDate !== "" ? loanDate : "1900-01-01"}
                                max="9999-12-31"
                                value={dueDate}
                                onChange={(e) => {
                                    setDueDate(e.target.value);
                                    setFormError("");
                                }}
                            />

                        </div>

                    </div>

                    <div className="loan-input-group">

                        <label>Description</label>

                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Enter description"
                        />

                    </div>

                    {formError !== "" && (
                        <p className="loan-error">{formError}</p>
                    )}

                    {formSuccess !== "" && (
                        <p className="loan-success">{formSuccess}</p>
                    )}

                    <button
                        type="submit"
                        className="loan-submit"
                        disabled={loading || props.loading}
                    >
                        {loading ? "Please wait..." : "Save " + labels.title}
                    </button>

                </form>

            </div>

            <div className="loan-history">

                <h3>{labels.title} Records</h3>

                {props.fetchError && (
                    <p className="loan-error">{props.fetchError}</p>
                )}

                {props.loading && (
                    <p className="no-loans">Loading records...</p>
                )}

                {!props.loading && !props.fetchError && loans.length === 0 && (
                    <p className="no-loans">{labels.emptyText}</p>
                )}

                {!props.loading && loans.map(function (loan) {

                    const loanId = getLoanId(loan);
                    const pending = getPending(loan);
                    const status = getStatus(loan);
                    const history = (loan.paymentHistory || []).slice().sort(function (a, b) {
                        return new Date(b.date) - new Date(a.date);
                    });
                    const form = paymentForms[loanId] || { amount: "", date: "", description: "" };
                    const cardMessage = cardMessages[loanId];

                    let progress = 0;

                    if (Number(loan.amount) > 0) {
                        progress = (Number(loan.paidAmount || 0) / Number(loan.amount)) * 100;
                    }

                    return (

                        <div className="loan-record-card" key={loanId}>

                            <div className="loan-record-top">

                                <div>
                                    <h4>{loan.personName || loan.person}</h4>
                                    {loan.description && <p>{loan.description}</p>}
                                </div>

                                <span className={"loan-status " + status.className}>
                                    {status.text}
                                </span>

                            </div>

                            <div className="loan-detail-grid">

                                <div>
                                    <span>{labels.amount}</span>
                                    <strong>{formatMoney(loan.amount)}</strong>
                                </div>

                                <div>
                                    <span>{labels.paid}</span>
                                    <strong>{formatMoney(loan.paidAmount)}</strong>
                                </div>

                                <div>
                                    <span>Pending Amount</span>
                                    <strong>{formatMoney(pending)}</strong>
                                </div>

                                <div>
                                    <span>{labels.date}</span>
                                    <strong>{formatDate(loan.date)}</strong>
                                </div>

                                <div>
                                    <span>{labels.dueDate}</span>
                                    <strong>{loan.dueDate ? formatDate(loan.dueDate) : "Not specified"}</strong>
                                </div>

                            </div>

                            <div className="loan-progress-bar">
                                <div className="loan-progress-fill" style={{ width: progress + "%" }}></div>
                            </div>

                            {pending > 0 && (

                                <div className="loan-payment-form">

                                    <input
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        placeholder={labels.paymentLabel}
                                        value={form.amount}
                                        onChange={(e) => updatePaymentForm(loanId, "amount", e.target.value)}
                                    />

                                    <input
                                        type="date"
                                        min={toDateString(loan.date)}
                                        max={todayDate}
                                        value={form.date}
                                        aria-label="Actual payment date"
                                        onChange={(e) => updatePaymentForm(loanId, "date", e.target.value)}
                                    />

                                    <input
                                        type="text"
                                        placeholder="Note (optional)"
                                        value={form.description}
                                        onChange={(e) => updatePaymentForm(loanId, "description", e.target.value)}
                                    />

                                    <button
                                        type="button"
                                        disabled={loading}
                                        onClick={() => addPayment(loan)}
                                    >
                                        {labels.paymentButton}
                                    </button>

                                </div>

                            )}

                            {cardMessage && cardMessage.text !== "" && (
                                <p className={cardMessage.isError ? "loan-error" : "loan-success"}>
                                    {cardMessage.text}
                                </p>
                            )}

                            <div className="repayment-history">

                                <h4>Repayment History</h4>

                                {history.length === 0 ? (

                                    <p>No repayment records yet</p>

                                ) : (

                                    history.map(function (payment) {

                                        const paymentId = payment._id;

                                        return (

                                            <div className="repayment-history-item" key={paymentId}>

                                                {editPaymentId === paymentId ? (

                                                    <div className="payment-edit-form">

                                                        <input
                                                            type="number"
                                                            min="1"
                                                            step="0.01"
                                                            value={editAmount}
                                                            onChange={(e) => setEditAmount(e.target.value)}
                                                        />

                                                        <input
                                                            type="date"
                                                            min={toDateString(loan.date)}
                                                            max={todayDate}
                                                            value={editDate}
                                                            onChange={(e) => setEditDate(e.target.value)}
                                                        />

                                                        <button type="button" disabled={loading} onClick={() => saveEdit(loan)}>
                                                            Save
                                                        </button>

                                                        <button type="button" disabled={loading} onClick={cancelEdit}>
                                                            Cancel
                                                        </button>

                                                    </div>

                                                ) : (

                                                    <>

                                                        <div>
                                                            <strong>{labels.paymentLabel}</strong>
                                                            <p>
                                                                {formatDate(payment.date)}
                                                                {payment.description ? " • " + payment.description : ""}
                                                            </p>
                                                        </div>

                                                        <strong>{formatMoney(payment.amount)}</strong>

                                                        <button type="button" disabled={loading} onClick={() => startEdit(payment)}>
                                                            Edit
                                                        </button>

                                                        <button type="button" disabled={loading} onClick={() => deletePayment(loan, paymentId)}>
                                                            Delete
                                                        </button>

                                                    </>

                                                )}

                                            </div>

                                        );

                                    })

                                )}

                            </div>

                            <button
                                type="button"
                                className="loan-delete-link"
                                disabled={loading}
                                onClick={() => deleteLoan(loan)}
                            >
                                Delete Record
                            </button>

                        </div>

                    );

                })}

            </div>

        </div>

    );

}

export default PersonLoanSection;
