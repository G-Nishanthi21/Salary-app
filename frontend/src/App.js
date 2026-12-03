import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import Salary from "./pages/Salary";
import Expenses from "./pages/Expenses";
import Loan from "./pages/Loans";
import OtherIncome from "./pages/OtherIncome";
import GroupSaving from "./pages/GroupSavings";
import Reports from "./pages/Reports";
import Transaction from "./pages/Transaction";
import Notifications from "./pages/Notifications";

import MainLayout from "./components/MainLayout";
import { isTokenExpired, handleSessionExpired } from "./utils/helpers";

const API_URL = "https://salary-app-ehfd.onrender.com";

// Returns the saved login token only if it is still valid.
// An expired token is removed so the user is sent to the login page.
function getValidToken() {

    const savedToken = localStorage.getItem("userToken");

    if (savedToken && isTokenExpired(savedToken)) {

        localStorage.removeItem("userToken");
        localStorage.removeItem("userDetails");
        localStorage.setItem("sessionExpired", "1");

        return null;
    }

    return savedToken;
}

function AppContent() {

    const [salaryHistory, setSalaryHistory] = useState([]);
    const [otherIncome, setOtherIncome] = useState([]);
    const [expenses, setExpenses] = useState([]);
    const [loans, setLoans] = useState([]);
    const [groupSavings, setGroupSavings] = useState([]);

    const [loanLoading, setLoanLoading] = useState(true);
    const [loanError, setLoanError] = useState("");

    const [token, setToken] = useState(getValidToken());

    const location = useLocation();

    useEffect(() => {
        setToken(getValidToken());
    }, [location]);

    // Fetch loans from MongoDB

    useEffect(() => {

        let active = true;

        setLoans([]);
        setLoanError("");

        if (!token) {
            setLoanLoading(false);
            return;
        }

        setLoanLoading(true);

        async function fetchLoans() {

            try {

                const response = await fetch(
                    `${API_URL}/api/loan/all`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json();

                if (response.status === 401) {
                    handleSessionExpired();
                    return;
                }

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch loans"
                    );
                }

                const formattedLoans = data.loans.map(function (loan) {

                    return {
                        ...loan,
                        id: loan._id,
                        person: loan.personName,
                        type: loan.loanType,
                        paidAmount: Number(loan.paidAmount || 0),
                        paymentHistory: loan.paymentHistory || []
                    };

                });

                if (active) {
                    setLoans(formattedLoans);
                }

            } catch (error) {

                if (active) {
                    setLoanError(error.message);
                }

                console.log("Loan fetch error:", error.message);

            } finally {

                if (active) {
                    setLoanLoading(false);
                }

            }

        }

        fetchLoans();

        return function () {
            active = false;
        };

    }, [token]);

    return (

        <Routes>

            <Route
                path="/"
                element={
                    token
                        ? <Navigate to="/dashboard" replace />
                        : <Navigate to="/login" replace />
                }
            />

            <Route path="/login" element={<Login />} />

            <Route path="/register" element={<Register />} />

            <Route
                element={
                    token
                        ? <MainLayout />
                        : <Navigate to="/login" replace />
                }
            >

                <Route
                    path="/dashboard"
                    element={
                        <Dashboard
                            salaryHistory={salaryHistory}
                            otherIncome={otherIncome}
                            expenses={expenses}
                            loans={loans}
                        />
                    }
                />

                <Route
                    path="/salary"
                    element={
                        <Salary
                            salaryHistory={salaryHistory}
                            setSalaryHistory={setSalaryHistory}
                        />
                    }
                />

                <Route
                    path="/expenses"
                    element={
                        <Expenses
                            expenses={expenses}
                            setExpenses={setExpenses}
                        />
                    }
                />

                <Route
                    path="/loans"
                    element={
                        <Loan
                            loans={loans}
                            setLoans={setLoans}
                            loading={loanLoading}
                            fetchError={loanError}
                        />
                    }
                />

                <Route
                    path="/other-income"
                    element={
                        <OtherIncome
                            otherIncome={otherIncome}
                            setOtherIncome={setOtherIncome}
                        />
                    }
                />

                <Route
                    path="/group-savings"
                    element={
                        <GroupSaving
                            groupSavings={groupSavings}
                            setGroupSavings={setGroupSavings}
                        />
                    }
                />

                <Route
                    path="/reports"
                    element={
                        <Reports
                            salaryHistory={salaryHistory}
                            otherIncome={otherIncome}
                            expenses={expenses}
                            loans={loans}
                        />
                    }
                />

                <Route
                    path="/transactions"
                    element={
                        <Transaction
                            salaryHistory={salaryHistory}
                            otherIncome={otherIncome}
                            expenses={expenses}
                            loans={loans}
                        />
                    }
                />

                <Route
                    path="/notifications"
                    element={<Notifications />}
                />

            </Route>

            <Route
                path="*"
                element={
                    <Navigate
                        to={token ? "/dashboard" : "/login"}
                        replace
                    />
                }
            />

        </Routes>

    );

}

function App() {

    return (

        <BrowserRouter>
            <AppContent />
        </BrowserRouter>

    );

}

export default App;