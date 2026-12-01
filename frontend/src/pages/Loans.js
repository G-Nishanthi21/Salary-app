import React, { useState } from "react";
import "../styles/Loans.css";

const API_URL = "https://salary-app-ehfd.onrender.com/api/loan";

function Loans(props) {

    const [loanType, setLoanType] = useState("Lent");
    const [personName, setPersonName] = useState("");
    const [amount, setAmount] = useState("");
    const [loanDate, setLoanDate] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [description, setDescription] = useState("");

    const [repaymentAmount, setRepaymentAmount] = useState("");
    const [repaymentDate, setRepaymentDate] = useState("");

    const [editPaymentId, setEditPaymentId] = useState("");
    const [editAmount, setEditAmount] = useState("");
    const [editDate, setEditDate] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const loans = props.loans || [];

    function getLoanId(loan) {
        return loan._id || loan.id;
    }

    function getPaidAmount(loan) {
        return Number(loan.paidAmount || 0);
    }

    function getPaymentHistory(loan) {

        if (loan.paymentHistory) {
            return loan.paymentHistory;
        }

        return [];
    }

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

    function updateLoanState(updatedLoan) {

        const formattedLoan = formatLoan(updatedLoan);

        props.setLoans(function (previousLoans) {

            return previousLoans.map(function (loan) {

                if (getLoanId(loan) === getLoanId(formattedLoan)) {
                    return formattedLoan;
                }

                return loan;

            });

        });

    }

    async function apiRequest(endpoint, method, body) {

        const token = localStorage.getItem("userToken");

        if (!token) {
            throw new Error("Please login again");
        }

        const options = {
            method: method,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            }
        };

        if (body !== undefined) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(
            `${API_URL}${endpoint}`,
            options
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Something went wrong"
            );
        }

        if (localStorage.getItem("userToken") !== token) {
            throw new Error("Login session changed");
        }

        return data;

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

    // ADD LOAN

    async function addLoan(e) {

        e.preventDefault();

        if (loading || props.loading) {
            return;
        }

        if (personName.trim() === "" || amount === "" || loanDate === "") {
            setError("Please fill all required fields");
            return;
        }

        if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
            setError("Enter a valid amount");
            return;
        }

        if (!isValidDate(loanDate)) {
            setError("Please select a valid loan date");
            return;
        }

        if (dueDate !== "" && !isValidDate(dueDate)) {
            setError("Please select a valid due date");
            return;
        }

        if (dueDate !== "" && dueDate < loanDate) {
            setError("Due date cannot be before loan date");
            return;
        }

        try {

            setLoading(true);
            setError("");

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

            const data = await apiRequest(
                "/add",
                "POST",
                newLoan
            );

            const savedLoan = formatLoan(data.loan);

            props.setLoans(function (previousLoans) {

                return [
                    ...previousLoans,
                    savedLoan
                ];

            });

            setPersonName("");
            setAmount("");
            setLoanDate("");
            setDueDate("");
            setDescription("");
            setError("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    // ADD REPAYMENT

    async function handleRepayment(id) {

        if (loading) {
            return;
        }

        if (
            repaymentAmount === "" ||
            !Number.isFinite(Number(repaymentAmount)) ||
            Number(repaymentAmount) <= 0
        ) {
            setError("Enter a valid repayment amount");
            return;
        }

        if (repaymentDate === "") {
            setError("Select repayment date");
            return;
        }

        if (!isValidDate(repaymentDate)) {
            setError("Please select a valid repayment date");
            return;
        }

        let validAmount = true;

        loans.forEach(function (loan) {

            if (getLoanId(loan) === id) {

                const remainingAmount =
                    Number(loan.amount) - getPaidAmount(loan);

                if (Number(repaymentAmount) > remainingAmount) {
                    validAmount = false;
                }

                if (repaymentDate < loan.date.substring(0, 10)) {
                    validAmount = false;
                }

            }

        });

        if (validAmount === false) {
            setError("Check repayment amount and date");
            return;
        }

        try {

            setLoading(true);
            setError("");

            const data = await apiRequest(
                `/payment/${id}`,
                "POST",
                {
                    amount: Number(repaymentAmount),
                    date: repaymentDate
                }
            );

            updateLoanState(data.loan);

            setRepaymentAmount("");
            setRepaymentDate("");
            setError("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    // EDIT REPAYMENT

    function editPayment(payment) {

        setEditPaymentId(payment._id || payment.id);
        setEditAmount(payment.amount);
        setEditDate(payment.date.substring(0, 10));
        setError("");

    }

    // SAVE EDITED REPAYMENT

    async function savePaymentEdit(loanId) {

        if (loading) {
            return;
        }

        if (
            editAmount === "" ||
            !Number.isFinite(Number(editAmount)) ||
            Number(editAmount) <= 0 ||
            editDate === ""
        ) {
            setError("Enter valid amount and date");
            return;
        }

        if (!isValidDate(editDate)) {
            setError("Please select a valid payment date");
            return;
        }

        let validAmount = true;

        loans.forEach(function (loan) {

            if (getLoanId(loan) === loanId) {

                let otherPayments = 0;

                const paymentHistory = getPaymentHistory(loan);

                paymentHistory.forEach(function (payment) {

                    if ((payment._id || payment.id) !== editPaymentId) {

                        otherPayments =
                            otherPayments + Number(payment.amount);

                    }

                });

                if (
                    otherPayments + Number(editAmount) >
                    Number(loan.amount)
                ) {
                    validAmount = false;
                }

                if (editDate < loan.date.substring(0, 10)) {
                    validAmount = false;
                }

            }

        });

        if (validAmount === false) {
            setError("Check payment amount and date");
            return;
        }

        try {

            setLoading(true);
            setError("");

            const data = await apiRequest(
                `/payment/${loanId}/${editPaymentId}`,
                "PUT",
                {
                    amount: Number(editAmount),
                    date: editDate
                }
            );

            updateLoanState(data.loan);

            setEditPaymentId("");
            setEditAmount("");
            setEditDate("");
            setError("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    // CANCEL EDIT

    function cancelPaymentEdit() {

        setEditPaymentId("");
        setEditAmount("");
        setEditDate("");
        setError("");

    }

    // DELETE REPAYMENT

    async function deletePayment(loanId, paymentId) {

        if (loading) {
            return;
        }

        try {

            setLoading(true);
            setError("");

            const data = await apiRequest(
                `/payment/${loanId}/${paymentId}`,
                "DELETE"
            );

            updateLoanState(data.loan);

            if (editPaymentId === paymentId) {
                cancelPaymentEdit();
            }

            setError("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    // DELETE LOAN

    async function deleteLoan(id) {

        if (loading) {
            return;
        }

        try {

            setLoading(true);
            setError("");

            await apiRequest(
                `/delete/${id}`,
                "DELETE"
            );

            props.setLoans(function (previousLoans) {

                const updatedLoans = [];

                previousLoans.forEach(function (loan) {

                    if (getLoanId(loan) !== id) {
                        updatedLoans.push(loan);
                    }

                });

                return updatedLoans;

            });

            setError("");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    // CALCULATE TOTAL LOANS

    let totalLent = 0;
    let totalBorrowed = 0;

    loans.forEach(function (loan) {

        const remainingAmount =
            Number(loan.amount) - getPaidAmount(loan);

        if (loan.type === "Lent") {

            totalLent = totalLent + remainingAmount;

        } else {

            totalBorrowed = totalBorrowed + remainingAmount;

        }

    });

    return (

        <div className="loans-page">

            <h2>Loans</h2>

            <p className="loans-subtitle">
                Manage money lent and borrowed
            </p>

            <div className="loan-summary">

                <div className="loan-summary-card lent-card">

                    <p>Money Lent</p>

                    <h3>
                        ₹{totalLent.toLocaleString("en-IN")}
                    </h3>

                </div>

                <div className="loan-summary-card borrowed-card">

                    <p>Money Borrowed</p>

                    <h3>
                        ₹{totalBorrowed.toLocaleString("en-IN")}
                    </h3>

                </div>

            </div>

            <div className="loan-form-card">

                <h3>Add Loan Details</h3>

                <form onSubmit={addLoan}>

                    <div className="loan-input-group">

                        <label>Loan Type</label>

                        <select
                            value={loanType}
                            onChange={(e) => setLoanType(e.target.value)}
                        >

                            <option value="Lent">
                                Money Lent
                            </option>

                            <option value="Borrowed">
                                Money Borrowed
                            </option>

                        </select>

                    </div>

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

                        <label>Amount</label>

                        <input
                            type="number"
                            min="1"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="Enter amount"
                        />

                    </div>

                    <div className="loan-input-group">

                        <label>Loan Date</label>

                        <input
                            type="date"
                            min="1000-01-01"
                            max="9999-12-31"
                            value={loanDate}
                            onChange={(e) => {
                                setLoanDate(e.target.value);
                                setError("");
                            }}
                        />

                    </div>

                    <div className="loan-input-group">

                        <label>
                            Expected Return / Repayment Date
                        </label>

                        <input
                            type="date"
                            min={loanDate !== "" ? loanDate : "1000-01-01"}
                            max="9999-12-31"
                            value={dueDate}
                            onChange={(e) => {
                                setDueDate(e.target.value);
                                setError("");
                            }}
                        />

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

                    {error !== "" && (

                        <p className="loan-error">
                            {error}
                        </p>

                    )}

                    <button
                        type="submit"
                        className="loan-submit"
                        disabled={loading || props.loading}
                    >

                        {loading ? "Please wait..." : "Add Loan"}

                    </button>

                </form>

            </div>

            <div className="loan-history">

                <h3>Loan History</h3>

                {props.fetchError && (

                    <p className="loan-error">
                        {props.fetchError}
                    </p>

                )}

                {props.loading && (

                    <p className="no-loans">
                        Loading loan records...
                    </p>

                )}

                {!props.loading && !props.fetchError && loans.length === 0 && (

                    <p className="no-loans">
                        No loan records found
                    </p>

                )}

                {!props.loading && loans.map(function (loan) {

                    const loanId = getLoanId(loan);

                    const remainingAmount =
                        Number(loan.amount) - getPaidAmount(loan);

                    const paymentHistory = getPaymentHistory(loan);

                    return (

                        <div
                            className="loan-history-item"
                            key={loanId}
                        >

                            <div className="loan-history-details">

                                <h4>{loan.person}</h4>

                                <p>
                                    {loan.type === "Lent"
                                        ? "Money Lent"
                                        : "Money Borrowed"}
                                </p>

                                <p>
                                    Loan Date: {loan.date.substring(0, 10)}
                                </p>

                                <p>
                                    Due Date: {loan.dueDate
                                        ? loan.dueDate.substring(0, 10)
                                        : "Not specified"}
                                </p>

                                <p>{loan.description}</p>

                                <p>
                                    Original Amount: ₹{loan.amount}
                                </p>

                                <p>
                                    Paid / Received: ₹{getPaidAmount(loan)}
                                </p>

                                <p>
                                    Remaining: ₹{remainingAmount}
                                </p>

                                {remainingAmount === 0 ? (

                                    <span className="lent-status">
                                        Fully Paid
                                    </span>

                                ) : (

                                    <span className="borrowed-status">
                                        Pending
                                    </span>

                                )}

                                <div className="repayment-history">

                                    <h4>Repayment History</h4>

                                    {paymentHistory.length === 0 ? (

                                        <p>No repayment records yet</p>

                                    ) : (

                                        paymentHistory.map(function (payment) {

                                            const paymentId =
                                                payment._id || payment.id;

                                            return (

                                                <div
                                                    className="repayment-history-item"
                                                    key={paymentId}
                                                >

                                                    {editPaymentId === paymentId ? (

                                                        <div className="payment-edit-form">

                                                            <input
                                                                type="number"
                                                                min="1"
                                                                value={editAmount}
                                                                onChange={(e) => setEditAmount(e.target.value)}
                                                            />

                                                            <input
                                                                type="date"
                                                                min={loan.date.substring(0, 10)}
                                                                max="9999-12-31"
                                                                value={editDate}
                                                                onChange={(e) => {
                                                                    setEditDate(e.target.value);
                                                                    setError("");
                                                                }}
                                                            />

                                                            <button
                                                                type="button"
                                                                disabled={loading}
                                                                onClick={() => savePaymentEdit(loanId)}
                                                            >
                                                                Save
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={loading}
                                                                onClick={cancelPaymentEdit}
                                                            >
                                                                Cancel
                                                            </button>

                                                        </div>

                                                    ) : (

                                                        <>

                                                            <div>

                                                                <strong>

                                                                    {loan.type === "Lent"
                                                                        ? "Amount Received"
                                                                        : "Amount Repaid"}

                                                                </strong>

                                                                <p>
                                                                    {payment.date.substring(0, 10)}
                                                                </p>

                                                            </div>

                                                            <strong>
                                                                ₹{payment.amount}
                                                            </strong>

                                                            <button
                                                                type="button"
                                                                disabled={loading}
                                                                onClick={() => editPayment(payment)}
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={loading}
                                                                onClick={() => deletePayment(loanId, paymentId)}
                                                            >
                                                                Delete
                                                            </button>

                                                        </>

                                                    )}

                                                </div>

                                            );

                                        })

                                    )}

                                </div>

                            </div>

                            <div className="loan-history-right">

                                <h4>₹{remainingAmount}</h4>

                                {remainingAmount > 0 && (

                                    <div className="repayment-section">

                                        <input
                                            type="number"
                                            min="1"
                                            value={repaymentAmount}
                                            onChange={(e) => setRepaymentAmount(e.target.value)}
                                            placeholder="Amount"
                                        />

                                        <input
                                            type="date"
                                            min={loan.date.substring(0, 10)}
                                            max="9999-12-31"
                                            value={repaymentDate}
                                            onChange={(e) => {
                                                setRepaymentDate(e.target.value);
                                                setError("");
                                            }}
                                        />

                                        <button
                                            type="button"
                                            disabled={loading}
                                            onClick={() => handleRepayment(loanId)}
                                        >

                                            {loan.type === "Lent"
                                                ? "Received"
                                                : "Repay"}

                                        </button>

                                    </div>

                                )}

                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => deleteLoan(loanId)}
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                    );

                })}

            </div>

        </div>

    );

}

export default Loans;