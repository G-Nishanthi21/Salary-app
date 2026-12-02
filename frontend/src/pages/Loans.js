import React, { useState } from "react";
import "../styles/Loans.css";
import PersonLoanSection from "../components/loans/PersonLoanSection";
import LoanManagementSection from "../components/loans/LoanManagementSection";

// Loans page with three separate tabs:
// Money Lent, Money Borrowed and Loan Management

const TABS = [
    { key: "Lent", label: "Money Lent" },
    { key: "Borrowed", label: "Money Borrowed" },
    { key: "Management", label: "Loan Management" }
];

function Loans(props) {

    let savedTab = "Lent";

    try {
        savedTab = localStorage.getItem("loansTab") || "Lent";
    } catch (error) {
        savedTab = "Lent";
    }

    const [activeTab, setActiveTab] = useState(savedTab);

    function changeTab(key) {

        setActiveTab(key);

        try {
            localStorage.setItem("loansTab", key);
        } catch (error) {
            // Ignore storage errors
        }

    }

    let subtitle = "Money you have given to other people";

    if (activeTab === "Borrowed") {
        subtitle = "Money you have borrowed from other people";
    } else if (activeTab === "Management") {
        subtitle = "Bank and finance loans paid in installments";
    }

    return (

        <div className="loans-page">

            <h2>Loans</h2>

            <p className="loans-subtitle">
                {subtitle}
            </p>

            <div className="loan-tabs" role="tablist">

                {TABS.map(function (tab) {

                    return (

                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.key}
                            className={activeTab === tab.key ? "loan-tab loan-tab-active" : "loan-tab"}
                            onClick={function () {
                                changeTab(tab.key);
                            }}
                        >
                            {tab.label}
                        </button>

                    );

                })}

            </div>

            {activeTab === "Lent" && (
                <PersonLoanSection
                    key="Lent"
                    loanType="Lent"
                    loans={props.loans}
                    setLoans={props.setLoans}
                    loading={props.loading}
                    fetchError={props.fetchError}
                />
            )}

            {activeTab === "Borrowed" && (
                <PersonLoanSection
                    key="Borrowed"
                    loanType="Borrowed"
                    loans={props.loans}
                    setLoans={props.setLoans}
                    loading={props.loading}
                    fetchError={props.fetchError}
                />
            )}

            {activeTab === "Management" && (
                <LoanManagementSection />
            )}

        </div>

    );

}

export default Loans;
