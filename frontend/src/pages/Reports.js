
import React, { useState, useEffect } from "react";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import "../styles/Reports.css";
import {
    apiRequest,
    getCurrentMonth,
    formatDate,
    formatMonth,
    formatMoney
} from "../utils/helpers";

function Reports() {

    const currentMonth = getCurrentMonth();

    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    const [report, setReport] = useState(null);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(function () {
        loadHistory();
    }, []);

    useEffect(function () {

        let active = true;

        async function loadReport() {

            try {

                setLoading(true);

                const data = await apiRequest("/api/report/month?month=" + selectedMonth, "GET");

                if (active) {
                    setReport(data.report);
                    setError("");
                }

            } catch (err) {

                if (active) {
                    setError(err.message || "Unable to load report");
                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }

        loadReport();

        return function () {
            active = false;
        };

    }, [selectedMonth]);

    async function loadHistory() {

        try {

            const data = await apiRequest("/api/report/history", "GET");

            setHistory(data.reports || []);

        } catch (err) {

            setHistory([]);

        }

    }

    // Rows used in the PDF, Excel and on screen
    function getSummaryRows(item) {

        return [
            ["Total Salary", item.totalSalary],
            ["Other Income", item.otherIncome],
            ["Total Income", item.totalIncome],
            ["Total Expenses", item.totalExpenses],
            ["Month Balance (Income - Expenses, this month only)", item.monthBalance],
            ["Opening Balance (carried forward from previous months)", item.openingBalance],
            ["Money Lent", item.moneyLent],
            ["Money Received from Lent", item.lentReceived],
            ["Money Borrowed", item.moneyBorrowed],
            ["Borrowed Money Repaid", item.borrowedRepaid],
            ["Loan Installment Payments", item.loanPayments],
            ["Group Savings Contributions", item.groupSavingsContributions],
            ["Net Cash Flow", item.netCashFlow],
            ["Closing Balance (overall balance at month end)", item.closingBalance]
        ];

    }

    function moneyText(value) {

        const amount = Math.round(Number(value || 0) * 100) / 100;

        if (amount < 0) {
            return "- Rs. " + Math.abs(amount).toLocaleString("en-IN");
        }

        return "Rs. " + amount.toLocaleString("en-IN");
    }

    function getFileName(extension) {
        return "Cresendo-Report-" + report.month + "." + extension;
    }

    function downloadPDF() {

        if (!report) {
            return;
        }

        const doc = new jsPDF();
        const pageHeight = doc.internal.pageSize.getHeight();
        let y = 20;

        function checkPage(space) {
            if (y + space > pageHeight - 15) {
                doc.addPage();
                y = 20;
            }
        }

        doc.setFontSize(20);
        doc.text("Cresendo Monthly Report", 20, y);
        y = y + 10;

        doc.setFontSize(12);
        doc.text("Month: " + report.monthLabel, 20, y);
        y = y + 7;
        doc.text("Status: " + report.status, 20, y);
        y = y + 12;

        doc.setFontSize(14);
        doc.text("Financial Summary", 20, y);
        y = y + 9;

        doc.setFontSize(11);

        getSummaryRows(report).forEach(function (row) {
            checkPage(8);
            doc.text(doc.splitTextToSize(row[0], 120), 20, y);
            doc.text(moneyText(row[1]), 190, y, { align: "right" });
            y = y + 7;
        });

        y = y + 6;
        checkPage(20);
        doc.setFontSize(14);
        doc.text("Category-wise Expenses", 20, y);
        y = y + 9;
        doc.setFontSize(11);

        if (report.categorySummary.length === 0) {
            doc.text("No expenses", 20, y);
            y = y + 7;
        }

        report.categorySummary.forEach(function (item) {
            checkPage(8);
            doc.text(item.category + " (" + item.count + ")", 20, y);
            doc.text(moneyText(item.amount), 190, y, { align: "right" });
            y = y + 7;
        });

        y = y + 6;
        checkPage(20);
        doc.setFontSize(14);
        doc.text("Transaction History", 20, y);
        y = y + 9;
        doc.setFontSize(9);

        if (report.transactions.length === 0) {
            doc.text("No transactions", 20, y);
        }

        report.transactions.forEach(function (item) {

            const sign = item.direction === "in" ? "+ " : "- ";
            const text = formatDate(item.date) + " | " + item.type + " | " +
                item.category + " | " + (item.title || "") +
                (item.description ? " (" + item.description + ")" : "");

            const lines = doc.splitTextToSize(text, 135);

            checkPage(lines.length * 5 + 3);
            doc.text(lines, 20, y);
            doc.text(sign + moneyText(item.amount), 190, y, { align: "right" });
            y = y + lines.length * 5 + 2;
        });

        doc.save(getFileName("pdf"));

    }

    function downloadExcel() {

        if (!report) {
            return;
        }

        const summaryData = [
            ["Cresendo Monthly Report"],
            ["Month", report.monthLabel],
            ["Status", report.status],
            [],
            ["Financial Summary", "Amount (Rs.)"]
        ];

        getSummaryRows(report).forEach(function (row) {
            summaryData.push([row[0], row[1]]);
        });

        const categoryData = [["Category", "Number of Expenses", "Amount (Rs.)"]];

        report.categorySummary.forEach(function (item) {
            categoryData.push([item.category, item.count, item.amount]);
        });

        const transactionData = [["Date", "Type", "Category", "Title", "Description", "Money In", "Money Out"]];

        report.transactions.forEach(function (item) {
            transactionData.push([
                item.date,
                item.type,
                item.category,
                item.title,
                item.description,
                item.direction === "in" ? item.amount : "",
                item.direction === "out" ? item.amount : ""
            ]);
        });

        const workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summaryData), "Summary");
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(categoryData), "Categories");
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(transactionData), "Transactions");

        XLSX.writeFile(workbook, getFileName("xlsx"));

    }

    let statusText = "Open (current month)";
    let statusClass = "report-status report-status-open";

    if (report && report.status === "Closed") {
        statusText = "Closed";
        statusClass = "report-status report-status-closed";
    } else if (report && report.status === "Upcoming") {
        statusText = "Upcoming month";
    }

    return (

        <div className="reports-page">

            <div className="reports-header">
                <div>
                    <h2>Reports & Insights</h2>
                    <p>Month-wise financial reports, closed automatically at month end</p>
                </div>
            </div>

            <div className="report-filter">

                <div>
                    <label>Select Month</label>

                    <input
                        type="month"
                        max="9999-12"
                        value={selectedMonth}
                        onChange={function (e) {
                            if (e.target.value !== "") {
                                setSelectedMonth(e.target.value);
                            }
                        }}
                    />
                </div>

                <div>
                    <label>Report Status</label>
                    <span className={statusClass}>{statusText}</span>
                </div>

            </div>

            {error !== "" && (
                <p className="report-error">{error}</p>
            )}

            {loading || !report ? (

                <div className="report-income-details">
                    <p>Loading report...</p>
                </div>

            ) : (

                <>

                    <div className="report-balance-card">

                        <p>{report.monthLabel} Balance</p>

                        <h1>{formatMoney(report.monthBalance)}</h1>

                        <span>
                            Income {formatMoney(report.totalIncome)} - Expenses {formatMoney(report.totalExpenses)} ({report.monthLabel} only)
                        </span>

                    </div>

                    <div className="report-overall-card">

                        <div>
                            <p>Overall Balance at Month End</p>
                            <span>
                                Carried forward {formatMoney(report.openingBalance)} + {report.monthLabel} cash flow {formatMoney(report.netCashFlow)}
                            </span>
                        </div>

                        <strong>{formatMoney(report.closingBalance)}</strong>

                    </div>

                    <div className="report-summary">

                        <div className="report-card income-card">
                            <p>Total Income</p>
                            <h2>{formatMoney(report.totalIncome)}</h2>
                            <small>Salary + Other Income</small>
                        </div>

                        <div className="report-card expense-card">
                            <p>Total Expenses</p>
                            <h2>{formatMoney(report.totalExpenses)}</h2>
                            <small>Money spent</small>
                        </div>

                        <div className="report-card lent-card">
                            <p>Money Lent</p>
                            <h2>{formatMoney(report.moneyLent)}</h2>
                            <small>Received back {formatMoney(report.lentReceived)}</small>
                        </div>

                        <div className="report-card borrowed-card">
                            <p>Money Borrowed</p>
                            <h2>{formatMoney(report.moneyBorrowed)}</h2>
                            <small>Repaid {formatMoney(report.borrowedRepaid)}</small>
                        </div>

                    </div>

                    <div className="report-income-details">

                        <h3>{report.monthLabel} Income &amp; Expenses</h3>

                        <div className="report-detail-row">
                            <span>Total Salary</span>
                            <strong className="report-positive">+ {formatMoney(report.totalSalary)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Other Income</span>
                            <strong className="report-positive">+ {formatMoney(report.otherIncome)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Total Income</span>
                            <strong>{formatMoney(report.totalIncome)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Total Expenses</span>
                            <strong className="report-negative">- {formatMoney(report.totalExpenses)}</strong>
                        </div>

                        <div className="report-detail-row final-balance">
                            <span>Month Balance (this month only)</span>
                            <strong>{formatMoney(report.monthBalance)}</strong>
                        </div>

                    </div>

                    <div className="report-income-details">

                        <h3>Overall Cash Flow</h3>

                        <div className="report-detail-row">
                            <span>Opening Balance (carried forward)</span>
                            <strong>{formatMoney(report.openingBalance)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Total Income</span>
                            <strong className="report-positive">+ {formatMoney(report.totalIncome)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Money Received from Lent</span>
                            <strong className="report-positive">+ {formatMoney(report.lentReceived)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Money Borrowed</span>
                            <strong className="report-positive">+ {formatMoney(report.moneyBorrowed)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Total Expenses</span>
                            <strong className="report-negative">- {formatMoney(report.totalExpenses)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Money Lent</span>
                            <strong className="report-negative">- {formatMoney(report.moneyLent)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Borrowed Money Repaid</span>
                            <strong className="report-negative">- {formatMoney(report.borrowedRepaid)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Loan Installment Payments</span>
                            <strong className="report-negative">- {formatMoney(report.loanPayments)}</strong>
                        </div>

                        <div className="report-detail-row">
                            <span>Group Savings Contributions</span>
                            <strong className="report-negative">- {formatMoney(report.groupSavingsContributions)}</strong>
                        </div>

                        <div className="report-detail-row final-balance">
                            <span>Closing Balance (overall at month end)</span>
                            <strong>{formatMoney(report.closingBalance)}</strong>
                        </div>

                    </div>

                    <div className="report-income-details">

                        <h3>Category-wise Expenses</h3>

                        {report.categorySummary.length === 0 ? (

                            <p className="report-empty">No expenses in {report.monthLabel}</p>

                        ) : (

                            report.categorySummary.map(function (item) {

                                let percent = 0;

                                if (report.totalExpenses > 0) {
                                    percent = (item.amount / report.totalExpenses) * 100;
                                }

                                return (

                                    <div className="report-category-row" key={item.category}>

                                        <div className="report-detail-row">
                                            <span>{item.category} ({item.count})</span>
                                            <strong>{formatMoney(item.amount)}</strong>
                                        </div>

                                        <div className="report-category-bar">
                                            <div style={{ width: percent + "%" }}></div>
                                        </div>

                                    </div>

                                );

                            })

                        )}

                    </div>

                    <div className="report-income-details">

                        <h3>Transaction History ({report.transactions.length})</h3>

                        {report.transactions.length === 0 ? (

                            <p className="report-empty">No transactions in {report.monthLabel}</p>

                        ) : (

                            report.transactions.map(function (item, index) {

                                return (

                                    <div className="report-transaction-row" key={index}>

                                        <div>
                                            <strong>{item.title}</strong>
                                            <p>{formatDate(item.date)} • {item.type} • {item.category}</p>
                                        </div>

                                        <strong className={item.direction === "in" ? "report-positive" : "report-negative"}>
                                            {item.direction === "in" ? "+ " : "- "}{formatMoney(item.amount)}
                                        </strong>

                                    </div>

                                );

                            })

                        )}

                    </div>

                    <div className="report-download">

                        <h3>Download Report</h3>

                        <p>
                            Download the {report.monthLabel} financial report
                        </p>

                        <div className="report-download-buttons">

                            <button
                                className="pdf-button"
                                onClick={downloadPDF}
                            >
                                ↓ Download PDF
                            </button>

                            <button
                                className="excel-button"
                                onClick={downloadExcel}
                            >
                                ↓ Download Excel
                            </button>

                        </div>

                    </div>

                </>

            )}

            <div className="report-income-details">

                <h3>Previous Monthly Reports</h3>

                {history.length === 0 ? (

                    <p className="report-empty">
                        No closed reports yet. Each month is closed automatically when it ends.
                    </p>

                ) : (

                    history.map(function (item) {

                        return (

                            <button
                                type="button"
                                key={item.month}
                                className={item.month === selectedMonth ? "report-history-item report-history-active" : "report-history-item"}
                                onClick={function () {
                                    setSelectedMonth(item.month);
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                            >

                                <div>
                                    <strong>{item.monthLabel || formatMonth(item.month)}</strong>
                                    <p>
                                        Income {formatMoney(item.totalIncome)} • Expenses {formatMoney(item.totalExpenses)}
                                    </p>
                                    <p>
                                        Overall at month end {formatMoney(item.closingBalance)}
                                    </p>
                                </div>

                                <span>{formatMoney(item.monthBalance)}</span>

                            </button>

                        );

                    })

                )}

            </div>

        </div>

    );

}

export default Reports;
