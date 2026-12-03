import React, { useState, useEffect } from "react";
import {
    apiRequest,
    getTodayDate,
    isValidDate,
    formatDate,
    formatMoney,
    toDateString,
    refreshNotifications
} from "../../utils/helpers";

const LOAN_TYPES = [
    "House Loan",
    "Vehicle Loan",
    "Personal Loan",
    "Gold Loan",
    "Finance Loan",
    "Education Loan",
    "Other Loan"
];

const EMPTY_FORM = {
    loanName: "",
    loanType: "House Loan",
    lenderName: "",
    totalAmount: "",
    installmentAmount: "",
    frequency: "Monthly",
    startDate: "",
    firstDueDate: "",
    openingPaidAmount: "",
    durationValue: "",
    durationUnit: "Months",
    description: ""
};

// Adds weeks or months to a "YYYY-MM-DD" date (month-end safe), returns "YYYY-MM-DD"
function addPeriods(dateString, count, frequency) {

    const parts = dateString.split("-").map(Number);
    let result;

    if (frequency === "Weekly") {

        result = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + count * 7));

    } else {

        const totalMonths = parts[1] - 1 + count;
        const year = parts[0] + Math.floor(totalMonths / 12);
        const month = ((totalMonths % 12) + 12) % 12;
        const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

        result = new Date(Date.UTC(year, month, Math.min(parts[2], lastDay)));
    }

    return result.toISOString().substring(0, 10);
}

// Installments needed to repay an amount (a smaller last installment counts as one)
function countInstallments(amount, installment) {

    const value = Math.round((Number(amount) / Number(installment)) * 100) / 100;

    return Math.ceil(value - 0.000001);
}

// Scheduled installments inside the loan duration (same rules as the server)
function getInstallmentsFromDuration(durationValue, durationUnit, frequency, firstDueDate) {

    const value = Number(durationValue);

    if (!Number.isInteger(value) || value <= 0) {
        return { error: "Enter a valid loan duration (whole number greater than zero)" };
    }

    if (frequency === "Monthly") {

        if (durationUnit === "Months") {
            return { count: value };
        }

        if (durationUnit === "Years") {
            return { count: value * 12 };
        }

        return { error: "For monthly payments, enter the loan duration in Months or Years" };
    }

    if (durationUnit === "Weeks") {
        return { count: value };
    }

    if (!isValidDate(firstDueDate)) {
        return { error: "Select the first payment due date to calculate weekly installments" };
    }

    const months = durationUnit === "Years" ? value * 12 : value;
    const start = new Date(firstDueDate + "T00:00:00Z");
    const end = new Date(addPeriods(firstDueDate, months, "Monthly") + "T00:00:00Z");
    const days = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));

    return { count: Math.round(days / 7) };
}

// Checks the form and returns { error } or { count, completionDate }
function checkSchedule(form) {

    const total = Number(form.totalAmount);
    const installment = Number(form.installmentAmount);

    if (form.durationValue === "") {
        return { error: "Please enter the loan duration" };
    }

    if (!(total > 0) || !(installment > 0)) {
        return { error: "Enter the total loan amount and installment amount" };
    }

    const result = getInstallmentsFromDuration(form.durationValue, form.durationUnit, form.frequency, form.firstDueDate);

    if (result.error) {
        return result;
    }

    const needed = countInstallments(total, installment);
    const durationText = form.durationValue + " " + form.durationUnit;

    if (result.count < needed) {
        return {
            error: durationText + " gives " + result.count + " installments of " + formatMoney(installment) +
                " (" + formatMoney(result.count * installment) + "), which is less than the total repayable amount of " +
                formatMoney(total) + ". This loan needs " + needed + " installments."
        };
    }

    if (result.count > needed) {
        return {
            error: formatMoney(total) + " is fully paid in " + needed + " installments of " + formatMoney(installment) +
                ", but " + durationText + " gives " + result.count + " installments. Please check the duration or amounts."
        };
    }

    let completionDate = "";

    if (isValidDate(form.firstDueDate)) {
        completionDate = addPeriods(form.firstDueDate, result.count - 1, form.frequency);
    }

    return { count: result.count, completionDate: completionDate };
}

// "18 Months", "1 Week"
function periodText(count, frequency) {

    const unit = frequency === "Weekly" ? "Week" : "Month";

    if (count === 1) {
        return "1 " + unit;
    }

    return count + " " + unit + "s";
}

// Days between today and a date ("YYYY-MM-DD")
function daysUntil(dateString, todayString) {

    const due = dateString.split("-").map(Number);
    const today = todayString.split("-").map(Number);

    const dueTime = Date.UTC(due[0], due[1] - 1, due[2]);
    const todayTime = Date.UTC(today[0], today[1] - 1, today[2]);

    return Math.round((dueTime - todayTime) / (24 * 60 * 60 * 1000));
}

function LoanManagementSection() {

    const todayDate = getTodayDate();

    const [loans, setLoans] = useState([]);
    const [pageLoading, setPageLoading] = useState(true);
    const [fetchError, setFetchError] = useState("");

    const [form, setForm] = useState(EMPTY_FORM);
    const [formError, setFormError] = useState("");
    const [formSuccess, setFormSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const [paymentForms, setPaymentForms] = useState({});
    const [cardMessages, setCardMessages] = useState({});

    const [editPaymentId, setEditPaymentId] = useState("");
    const [editAmount, setEditAmount] = useState("");
    const [editDate, setEditDate] = useState("");

    const [openHistory, setOpenHistory] = useState({});

    useEffect(function () {
        loadLoans();
    }, []);

    async function loadLoans() {

        try {

            setPageLoading(true);

            const data = await apiRequest("/api/loan-management/all", "GET");

            setLoans(data.loans || []);
            setFetchError("");

        } catch (err) {

            setFetchError(err.message || "Unable to load loans");

        } finally {

            setPageLoading(false);

        }

    }

    function updateForm(field, value) {

        setForm(function (previous) {
            return { ...previous, [field]: value };
        });

        setFormError("");
        setFormSuccess("");
    }

    function setCardMessage(loanId, text, isError) {

        setCardMessages(function (previous) {
            return { ...previous, [loanId]: { text: text, isError: isError } };
        });

    }

    function replaceLoan(updatedLoan) {

        setLoans(function (previous) {

            return previous.map(function (loan) {

                if (loan._id === updatedLoan._id) {
                    return updatedLoan;
                }

                return loan;
            });
        });

    }

    // Amount still due for the current installment (handles partial payments)
    function getCurrentInstallmentDue(loan) {

        const installment = Number(loan.installmentAmount);
        const paid = Number(loan.paidAmount || 0);
        const remaining = Number(loan.remainingBalance || 0);

        let due = installment - (paid % installment);

        if (due > remaining) {
            due = remaining;
        }

        return Math.round(due * 100) / 100;
    }

    // ADD LOAN

    async function addLoan(e) {

        e.preventDefault();

        if (loading) {
            return;
        }

        if (
            form.loanName.trim() === "" ||
            form.lenderName.trim() === "" ||
            form.totalAmount === "" ||
            form.installmentAmount === "" ||
            form.startDate === "" ||
            form.firstDueDate === ""
        ) {
            setFormError("Please fill all required fields");
            return;
        }

        const total = Number(form.totalAmount);
        const installment = Number(form.installmentAmount);
        const openingPaid = Number(form.openingPaidAmount || 0);

        if (total <= 0 || installment <= 0) {
            setFormError("Amounts must be greater than zero");
            return;
        }

        if (installment > total) {
            setFormError("Installment amount cannot be more than the total loan amount");
            return;
        }

        if (openingPaid < 0 || openingPaid >= total) {
            setFormError("Amount already paid must be less than the total loan amount");
            return;
        }

        if (!isValidDate(form.startDate) || !isValidDate(form.firstDueDate)) {
            setFormError("Please select valid dates");
            return;
        }

        if (form.firstDueDate < form.startDate) {
            setFormError("First payment due date cannot be before the loan start date");
            return;
        }

        const schedule = checkSchedule(form);

        if (schedule.error) {
            setFormError(schedule.error);
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan-management/add", "POST", {
                loanName: form.loanName.trim(),
                loanType: form.loanType,
                lenderName: form.lenderName.trim(),
                totalAmount: total,
                installmentAmount: installment,
                frequency: form.frequency,
                startDate: form.startDate,
                firstDueDate: form.firstDueDate,
                openingPaidAmount: openingPaid,
                durationValue: Number(form.durationValue),
                durationUnit: form.durationUnit,
                description: form.description
            });

            setLoans(function (previous) {
                return [data.loan, ...previous];
            });

            setForm(EMPTY_FORM);
            setFormSuccess("Loan added successfully");
            refreshNotifications();

        } catch (err) {

            setFormError(err.message);

        } finally {

            setLoading(false);

        }

    }

    // RECORD INSTALLMENT PAYMENT

    function updatePaymentForm(loanId, field, value) {

        setPaymentForms(function (previous) {

            const current = previous[loanId] || { amount: "", date: "", description: "" };

            return { ...previous, [loanId]: { ...current, [field]: value } };
        });

        setCardMessage(loanId, "", false);
    }

    async function addPayment(loan) {

        const loanId = loan._id;
        const payment = paymentForms[loanId] || { amount: "", date: "", description: "" };

        if (loading) {
            return;
        }

        if (payment.amount === "" || Number(payment.amount) <= 0) {
            setCardMessage(loanId, "Enter a valid payment amount", true);
            return;
        }

        if (Number(payment.amount) > Number(loan.remainingBalance)) {
            setCardMessage(loanId, "Payment cannot be more than the remaining balance (" + formatMoney(loan.remainingBalance) + ")", true);
            return;
        }

        if (payment.date === "" || !isValidDate(payment.date)) {
            setCardMessage(loanId, "Please select the actual payment date", true);
            return;
        }

        if (payment.date > todayDate) {
            setCardMessage(loanId, "Payment date cannot be a future date", true);
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan-management/payment/" + loanId, "POST", {
                amount: Number(payment.amount),
                paymentDate: payment.date,
                description: payment.description
            });

            replaceLoan(data.loan);

            setPaymentForms(function (previous) {
                const updated = { ...previous };
                delete updated[loanId];
                return updated;
            });

            setCardMessage(loanId, data.message, false);
            refreshNotifications();

        } catch (err) {

            setCardMessage(loanId, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    // EDIT / DELETE PAYMENTS

    function startEdit(payment) {

        setEditPaymentId(payment._id);
        setEditAmount(payment.amount);
        setEditDate(toDateString(payment.paymentDate));

    }

    function cancelEdit() {

        setEditPaymentId("");
        setEditAmount("");
        setEditDate("");

    }

    async function saveEdit(loan) {

        if (loading) {
            return;
        }

        if (editAmount === "" || Number(editAmount) <= 0) {
            setCardMessage(loan._id, "Enter a valid payment amount", true);
            return;
        }

        if (!isValidDate(editDate) || editDate > todayDate) {
            setCardMessage(loan._id, "Please select a valid past payment date", true);
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan-management/payment/" + loan._id + "/" + editPaymentId, "PUT", {
                amount: Number(editAmount),
                paymentDate: editDate
            });

            replaceLoan(data.loan);
            cancelEdit();
            setCardMessage(loan._id, "Payment updated successfully", false);
            refreshNotifications();

        } catch (err) {

            setCardMessage(loan._id, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    async function deletePayment(loan, paymentId) {

        if (loading || !window.confirm("Delete this installment payment?")) {
            return;
        }

        try {

            setLoading(true);

            const data = await apiRequest("/api/loan-management/payment/" + loan._id + "/" + paymentId, "DELETE");

            replaceLoan(data.loan);
            setCardMessage(loan._id, "Payment deleted", false);
            refreshNotifications();

        } catch (err) {

            setCardMessage(loan._id, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    async function deleteLoan(loan) {

        if (loading || !window.confirm("Delete " + loan.loanName + " and its payment history?")) {
            return;
        }

        try {

            setLoading(true);

            await apiRequest("/api/loan-management/delete/" + loan._id, "DELETE");

            setLoans(function (previous) {

                const updated = [];

                previous.forEach(function (item) {
                    if (item._id !== loan._id) {
                        updated.push(item);
                    }
                });

                return updated;
            });

            refreshNotifications();

        } catch (err) {

            setCardMessage(loan._id, err.message, true);

        } finally {

            setLoading(false);

        }

    }

    // TOTALS AND REMINDERS

    let totalOutstanding = 0;
    let totalPaid = 0;
    let activeCount = 0;
    const reminders = [];

    loans.forEach(function (loan) {

        totalOutstanding = totalOutstanding + Number(loan.remainingBalance || 0);
        totalPaid = totalPaid + Number(loan.paidAmount || 0);

        if (loan.status !== "Completed") {

            activeCount = activeCount + 1;

            const due = toDateString(loan.nextDueDate);

            if (due !== "") {

                const days = daysUntil(due, todayDate);

                if (days <= 7) {
                    reminders.push({ loan: loan, days: days, due: due });
                }
            }
        }
    });

    reminders.sort(function (a, b) {
        return a.days - b.days;
    });

    return (

        <div className="loan-section">

            <div className="loan-summary loan-summary-three">

                <div className="loan-summary-card lent-card">
                    <p>Total Loan Outstanding</p>
                    <h3>{formatMoney(totalOutstanding)}</h3>
                </div>

                <div className="loan-summary-card borrowed-card">
                    <p>Total Amount Paid</p>
                    <h3>{formatMoney(totalPaid)}</h3>
                </div>

                <div className="loan-summary-card loan-summary-highlight">
                    <p>Active Loans</p>
                    <h3>{activeCount}</h3>
                </div>

            </div>

            {reminders.length > 0 && (

                <div className="loan-reminder-box">

                    <h3>Upcoming Payment Reminders</h3>

                    {reminders.map(function (item) {

                        let text = "Due in " + item.days + " days";
                        let className = "loan-reminder-item";

                        if (item.days < 0) {
                            text = "Overdue by " + Math.abs(item.days) + " day(s)";
                            className = className + " loan-reminder-overdue";
                        } else if (item.days === 0) {
                            text = "Due today";
                            className = className + " loan-reminder-today";
                        } else if (item.days === 1) {
                            text = "Due tomorrow";
                        }

                        return (

                            <div className={className} key={item.loan._id}>

                                <div>
                                    <strong>{item.loan.loanName}</strong>
                                    <p>{formatDate(item.due)} • {text}</p>
                                </div>

                                <strong>{formatMoney(getCurrentInstallmentDue(item.loan))}</strong>

                            </div>

                        );

                    })}

                </div>

            )}

            <div className="loan-form-card">

                <h3>Add New Loan</h3>

                <form onSubmit={addLoan}>

                    <div className="loan-form-grid">

                        <div className="loan-input-group">
                            <label>Loan Name</label>
                            <input
                                type="text"
                                placeholder="Example: Bike Loan"
                                value={form.loanName}
                                onChange={(e) => updateForm("loanName", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Loan Type</label>
                            <select
                                value={form.loanType}
                                onChange={(e) => updateForm("loanType", e.target.value)}
                            >
                                {LOAN_TYPES.map(function (type) {
                                    return <option key={type} value={type}>{type}</option>;
                                })}
                            </select>
                        </div>

                        <div className="loan-input-group">
                            <label>Bank / Finance Company Name</label>
                            <input
                                type="text"
                                placeholder="Example: SBI"
                                value={form.lenderName}
                                onChange={(e) => updateForm("lenderName", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Total Loan Amount (repayable)</label>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                placeholder="Enter total amount"
                                value={form.totalAmount}
                                onChange={(e) => updateForm("totalAmount", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Installment Amount</label>
                            <input
                                type="number"
                                min="1"
                                step="0.01"
                                placeholder="Enter installment amount"
                                value={form.installmentAmount}
                                onChange={(e) => updateForm("installmentAmount", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Payment Frequency</label>
                            <select
                                value={form.frequency}
                                onChange={(e) => updateForm("frequency", e.target.value)}
                            >
                                <option value="Monthly">Monthly</option>
                                <option value="Weekly">Weekly</option>
                            </select>
                        </div>

                        <div className="loan-input-group">
                            <label>Loan Duration</label>
                            <div className="loan-duration-row">
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    placeholder="Example: 24"
                                    value={form.durationValue}
                                    onChange={(e) => updateForm("durationValue", e.target.value)}
                                />
                                <select
                                    value={form.durationUnit}
                                    aria-label="Duration unit"
                                    onChange={(e) => updateForm("durationUnit", e.target.value)}
                                >
                                    <option value="Weeks">Weeks</option>
                                    <option value="Months">Months</option>
                                    <option value="Years">Years</option>
                                </select>
                            </div>
                        </div>

                        <div className="loan-input-group">
                            <label>Loan Start Date</label>
                            <input
                                type="date"
                                min="1900-01-01"
                                max="9999-12-31"
                                value={form.startDate}
                                onChange={(e) => updateForm("startDate", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>First Payment Due Date</label>
                            <input
                                type="date"
                                min={form.startDate !== "" ? form.startDate : "1900-01-01"}
                                max="9999-12-31"
                                value={form.firstDueDate}
                                onChange={(e) => updateForm("firstDueDate", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Amount Already Paid (optional)</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="Paid before adding to Cresendo"
                                value={form.openingPaidAmount}
                                onChange={(e) => updateForm("openingPaidAmount", e.target.value)}
                            />
                        </div>

                        <div className="loan-input-group">
                            <label>Description</label>
                            <input
                                type="text"
                                placeholder="Enter description"
                                value={form.description}
                                onChange={(e) => updateForm("description", e.target.value)}
                            />
                        </div>

                    </div>

                    {form.durationValue !== "" && form.totalAmount !== "" && form.installmentAmount !== "" && (function () {

                        const schedule = checkSchedule(form);

                        if (schedule.error) {
                            return <p className="loan-schedule-preview loan-schedule-warning">{schedule.error}</p>;
                        }

                        return (
                            <p className="loan-schedule-preview">
                                Total installments: <strong>{schedule.count}</strong>
                                {schedule.completionDate !== "" && (
                                    <> • Expected completion: <strong>{formatDate(schedule.completionDate)}</strong></>
                                )}
                            </p>
                        );

                    })()}

                    {formError !== "" && <p className="loan-error">{formError}</p>}

                    {formSuccess !== "" && <p className="loan-success">{formSuccess}</p>}

                    <button type="submit" className="loan-submit" disabled={loading}>
                        {loading ? "Please wait..." : "Save Loan"}
                    </button>

                </form>

            </div>

            <div className="loan-history">

                <h3>My Loans</h3>

                {fetchError !== "" && <p className="loan-error">{fetchError}</p>}

                {pageLoading && <p className="no-loans">Loading loans...</p>}

                {!pageLoading && fetchError === "" && loans.length === 0 && (
                    <p className="no-loans">No loans added yet</p>
                )}

                {!pageLoading && loans.map(function (loan) {

                    const loanId = loan._id;
                    const total = Number(loan.totalAmount);
                    const paid = Number(loan.paidAmount || 0);
                    const progress = total > 0 ? (paid / total) * 100 : 0;
                    const isCompleted = loan.status === "Completed";
                    const payment = paymentForms[loanId] || { amount: "", date: "", description: "" };
                    const cardMessage = cardMessages[loanId];
                    const payments = (loan.payments || []).slice().sort(function (a, b) {
                        return new Date(b.paymentDate) - new Date(a.paymentDate);
                    });
                    const showHistory = openHistory[loanId] === true;

                    // Installment details (older loans without a duration are calculated from the amounts)
                    let totalInstallments = Number(loan.totalInstallments || 0);

                    if (totalInstallments <= 0 && Number(loan.installmentAmount) > 0) {
                        totalInstallments = countInstallments(total, loan.installmentAmount);
                    }

                    let remainingInstallments = Number(loan.remainingInstallments || 0);

                    if (loan.remainingInstallments === undefined && Number(loan.installmentAmount) > 0) {
                        remainingInstallments = isCompleted ? 0 : countInstallments(loan.remainingBalance, loan.installmentAmount);
                    }

                    const paidInstallments = totalInstallments - remainingInstallments;

                    let durationText = "Not specified";

                    if (loan.durationValue) {
                        durationText = loan.durationValue + " " + loan.durationUnit;
                    }

                    return (

                        <div className="loan-record-card" key={loanId}>

                            <div className="loan-record-top">

                                <div>
                                    <h4>{loan.loanName}</h4>
                                    <p>{loan.loanType} • {loan.lenderName}</p>
                                    {loan.description && <p>{loan.description}</p>}
                                </div>

                                <span className={"loan-status " + (isCompleted ? "loan-status-completed" : "loan-status-pending")}>
                                    {isCompleted ? "Completed" : "Active"}
                                </span>

                            </div>

                            <div className="loan-detail-grid">

                                <div>
                                    <span>Total Loan Amount</span>
                                    <strong>{formatMoney(total)}</strong>
                                </div>

                                <div>
                                    <span>{loan.frequency} Installment</span>
                                    <strong>{formatMoney(loan.installmentAmount)}</strong>
                                </div>

                                <div>
                                    <span>Total Amount Paid</span>
                                    <strong>{formatMoney(paid)}</strong>
                                </div>

                                <div>
                                    <span>Remaining Balance</span>
                                    <strong>{formatMoney(loan.remainingBalance)}</strong>
                                </div>

                                <div>
                                    <span>Loan Duration</span>
                                    <strong>{durationText}</strong>
                                </div>

                                <div>
                                    <span>Remaining Duration</span>
                                    <strong>{isCompleted ? "-" : periodText(remainingInstallments, loan.frequency)}</strong>
                                </div>

                                <div>
                                    <span>Total Installments</span>
                                    <strong>{totalInstallments}</strong>
                                </div>

                                <div>
                                    <span>Paid Installments</span>
                                    <strong>{paidInstallments}</strong>
                                </div>

                                <div>
                                    <span>Remaining Installments</span>
                                    <strong>{remainingInstallments}</strong>
                                </div>

                                <div>
                                    <span>Loan Start Date</span>
                                    <strong>{formatDate(loan.startDate)}</strong>
                                </div>

                                <div>
                                    <span>First Payment Due</span>
                                    <strong>{formatDate(loan.firstDueDate)}</strong>
                                </div>

                                <div>
                                    <span>Next Payment Due</span>
                                    <strong>{isCompleted ? "-" : formatDate(loan.nextDueDate)}</strong>
                                </div>

                                <div>
                                    <span>{isCompleted ? "Completed On" : "Expected Completion"}</span>
                                    <strong>
                                        {isCompleted
                                            ? (loan.completedDate ? formatDate(loan.completedDate) : "-")
                                            : (loan.expectedCompletionDate ? formatDate(loan.expectedCompletionDate) : "-")}
                                    </strong>
                                </div>

                                {!isCompleted && (
                                    <div>
                                        <span>Due This Installment</span>
                                        <strong>{formatMoney(getCurrentInstallmentDue(loan))}</strong>
                                    </div>
                                )}

                            </div>

                            <div className="loan-progress-info">
                                <span>Payment Progress ({paidInstallments} of {totalInstallments} installments)</span>
                                <strong>{Math.round(progress)}%</strong>
                            </div>

                            <div className="loan-progress-bar">
                                <div className="loan-progress-fill" style={{ width: progress + "%" }}></div>
                            </div>

                            {Number(loan.openingPaidAmount || 0) > 0 && (
                                <p className="loan-note">
                                    Includes {formatMoney(loan.openingPaidAmount)} paid before adding this loan.
                                </p>
                            )}

                            {!isCompleted && (

                                <div className="loan-payment-form">

                                    <input
                                        type="number"
                                        min="1"
                                        step="0.01"
                                        placeholder={"Amount (e.g. " + getCurrentInstallmentDue(loan) + ")"}
                                        value={payment.amount}
                                        onChange={(e) => updatePaymentForm(loanId, "amount", e.target.value)}
                                    />

                                    <input
                                        type="date"
                                        min={toDateString(loan.startDate)}
                                        max={todayDate}
                                        aria-label="Actual payment date"
                                        value={payment.date}
                                        onChange={(e) => updatePaymentForm(loanId, "date", e.target.value)}
                                    />

                                    <input
                                        type="text"
                                        placeholder="Note (optional)"
                                        value={payment.description}
                                        onChange={(e) => updatePaymentForm(loanId, "description", e.target.value)}
                                    />

                                    <button type="button" disabled={loading} onClick={() => addPayment(loan)}>
                                        Record Payment
                                    </button>

                                </div>

                            )}

                            {cardMessage && cardMessage.text !== "" && (
                                <p className={cardMessage.isError ? "loan-error" : "loan-success"}>
                                    {cardMessage.text}
                                </p>
                            )}

                            <button
                                type="button"
                                className="loan-toggle-history"
                                onClick={function () {
                                    setOpenHistory(function (previous) {
                                        return { ...previous, [loanId]: !showHistory };
                                    });
                                }}
                            >
                                {showHistory ? "Hide" : "Show"} Installment History ({payments.length})
                            </button>

                            {showHistory && (

                                <div className="repayment-history">

                                    <h4>Installment Payment History</h4>

                                    {payments.length === 0 ? (

                                        <p>No installment payments recorded yet</p>

                                    ) : (

                                        payments.map(function (item) {

                                            return (

                                                <div className="repayment-history-item" key={item._id}>

                                                    {editPaymentId === item._id ? (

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
                                                                min={toDateString(loan.startDate)}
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
                                                                <strong>Paid on {formatDate(item.paymentDate)}</strong>
                                                                <p>
                                                                    For installment due {formatDate(item.installmentDueDate)}
                                                                    {item.description ? " • " + item.description : ""}
                                                                </p>
                                                            </div>

                                                            <strong>{formatMoney(item.amount)}</strong>

                                                            <button type="button" disabled={loading} onClick={() => startEdit(item)}>
                                                                Edit
                                                            </button>

                                                            <button type="button" disabled={loading} onClick={() => deletePayment(loan, item._id)}>
                                                                Delete
                                                            </button>

                                                        </>

                                                    )}

                                                </div>

                                            );

                                        })

                                    )}

                                </div>

                            )}

                            <button
                                type="button"
                                className="loan-delete-link"
                                disabled={loading}
                                onClick={() => deleteLoan(loan)}
                            >
                                Delete Loan
                            </button>

                        </div>

                    );

                })}

            </div>

        </div>

    );

}

export default LoanManagementSection;
