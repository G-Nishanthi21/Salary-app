
import React, { useState } from "react";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import "../styles/Reports.css";

function Reports(props) {

    const [reportType, setReportType] = useState("Monthly");

    const [selectedDate, setSelectedDate] = useState(
        new Date().getFullYear() + "-" +
        String(new Date().getMonth() + 1).padStart(2, "0") + "-" +
        String(new Date().getDate()).padStart(2, "0")
    );

    const salaryHistory = props.salaryHistory || [];
    const otherIncome = props.otherIncome || [];
    const expenses = props.expenses || [];
    const loans = props.loans || [];

    let totalSalary = 0;
    let totalOtherIncome = 0;
    let totalExpenses = 0;
    let totalLent = 0;
    let totalBorrowed = 0;

    let salaryList = [];
    let otherIncomeList = [];
    let expenseList = [];
    let loanList = [];

    function checkDate(date) {

        if (!date) {
            return false;
        }

        let transactionDate = String(date).substring(0, 10);

        if (reportType === "Daily") {
            return transactionDate === selectedDate;
        }

        if (reportType === "Monthly") {
            return transactionDate.substring(0, 7) === selectedDate.substring(0, 7);
        }

        if (reportType === "Yearly") {
            return transactionDate.substring(0, 4) === selectedDate.substring(0, 4);
        }

        return false;
    }

    salaryHistory.forEach(function (item) {

        if (checkDate(item.date)) {

            totalSalary = totalSalary + Number(item.amount);
            salaryList.push(item);

        }

    });

    otherIncome.forEach(function (item) {

        if (checkDate(item.date)) {

            totalOtherIncome = totalOtherIncome + Number(item.amount);
            otherIncomeList.push(item);

        }

    });

    expenses.forEach(function (item) {

        if (checkDate(item.date)) {

            totalExpenses = totalExpenses + Number(item.amount);
            expenseList.push(item);

        }

    });

    loans.forEach(function (item) {

        if (checkDate(item.date)) {

            loanList.push(item);

            if (item.type === "Lent") {
                totalLent = totalLent + Number(item.amount);
            }

            if (item.type === "Borrowed") {
                totalBorrowed = totalBorrowed + Number(item.amount);
            }

        }

    });

    let totalIncome = totalSalary + totalOtherIncome;

    let remainingBalance = totalIncome - totalExpenses;

    let cashBalance = remainingBalance - totalLent + totalBorrowed;

    let transactions = [];

    salaryList.forEach(function (item) {

        transactions.push({
            type: "Salary",
            description: "Salary Income",
            amount: Number(item.amount),
            date: item.date
        });

    });

    otherIncomeList.forEach(function (item) {

        transactions.push({
            type: "Other Income",
            description: item.description,
            amount: Number(item.amount),
            date: item.date
        });

    });

    expenseList.forEach(function (item) {

        transactions.push({
            type: "Expense",
            description: item.description || item.category,
            amount: Number(item.amount),
            date: item.date
        });

    });

    loanList.forEach(function (item) {

        transactions.push({
            type: item.type,
            description: item.person,
            amount: Number(item.amount),
            date: item.date
        });

    });

    function getPeriodName() {

        if (reportType === "Daily") {
            return selectedDate;
        }

        if (reportType === "Monthly") {
            return selectedDate.substring(0, 7);
        }

        return selectedDate.substring(0, 4);
    }

    function downloadPDF() {

        const doc = new jsPDF();

        doc.setFontSize(20);
        doc.text("My Finance Report", 20, 20);

        doc.setFontSize(12);
        doc.text("Period: " + reportType, 20, 35);
        doc.text("Date: " + getPeriodName(), 20, 45);

        doc.setFontSize(14);
        doc.text("Financial Summary", 20, 65);

        doc.setFontSize(11);
        doc.text("Total Salary: Rs. " + totalSalary, 20, 80);
        doc.text("Other Income: Rs. " + totalOtherIncome, 20, 90);
        doc.text("Total Income: Rs. " + totalIncome, 20, 100);
        doc.text("Total Expenses: Rs. " + totalExpenses, 20, 110);
        doc.text("Remaining Balance: Rs. " + remainingBalance, 20, 120);
        doc.text("Money Lent: Rs. " + totalLent, 20, 130);
        doc.text("Money Borrowed: Rs. " + totalBorrowed, 20, 140);
        doc.text("Cash Balance: Rs. " + cashBalance, 20, 150);

        doc.setFontSize(14);
        doc.text("Transaction Details", 20, 170);

        let y = 185;

        transactions.forEach(function (item) {

            if (y > 270) {
                doc.addPage();
                y = 20;
            }

            doc.setFontSize(10);

            doc.text(
                String(item.date) + " | " +
                item.type + " | " +
                String(item.description || "") + " | Rs. " +
                item.amount,
                20,
                y
            );

            y = y + 8;

        });

        doc.save("Finance-Report.pdf");

    }

    function downloadExcel() {

        let summaryData = [
            ["My Finance Report"],
            ["Report Type", reportType],
            ["Period", getPeriodName()],
            [],
            ["Financial Summary", "Amount"],
            ["Total Salary", totalSalary],
            ["Other Income", totalOtherIncome],
            ["Total Income", totalIncome],
            ["Total Expenses", totalExpenses],
            ["Remaining Balance", remainingBalance],
            ["Money Lent", totalLent],
            ["Money Borrowed", totalBorrowed],
            ["Cash Balance", cashBalance]
        ];

        let transactionData = [
            ["Date", "Type", "Description", "Amount"]
        ];

        transactions.forEach(function (item) {

            transactionData.push([
                item.date,
                item.type,
                item.description,
                item.amount
            ]);

        });

        let summarySheet = XLSX.utils.aoa_to_sheet(summaryData);

        let transactionSheet = XLSX.utils.aoa_to_sheet(transactionData);

        let workbook = XLSX.utils.book_new();

        XLSX.utils.book_append_sheet(
            workbook,
            summarySheet,
            "Summary"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            transactionSheet,
            "Transactions"
        );

        XLSX.writeFile(workbook, "Finance-Report.xlsx");

    }

    return (

        <div className="reports-page">

            <div className="reports-header">
                <div>
                    <h2>Reports & Insights</h2>
                    <p>Understand your financial activities</p>
                </div>
            </div>

            <div className="report-filter">

                <div>
                    <label>Report Period</label>

                    <select
                        value={reportType}
                        onChange={function (e) {
                            setReportType(e.target.value);
                        }}
                    >
                        <option value="Daily">Daily</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Yearly">Yearly</option>
                    </select>
                </div>

                <div>
                    <label>Select Date</label>

                    <input
                        type="date"
                        value={selectedDate}
                        onChange={function (e) {
                            setSelectedDate(e.target.value);
                        }}
                    />
                </div>

            </div>

            <div className="report-balance-card">

                <p>Remaining Balance After Expenses</p>

                <h1>
                    ₹{remainingBalance.toLocaleString("en-IN")}
                </h1>

                <span>
                    Total Income - Total Expenses
                </span>

            </div>

            <div className="report-summary">

                <div className="report-card income-card">
                    <p>Total Income</p>
                    <h2>₹{totalIncome.toLocaleString("en-IN")}</h2>
                    <small>Salary + Other Income</small>
                </div>

                <div className="report-card expense-card">
                    <p>Total Expenses</p>
                    <h2>₹{totalExpenses.toLocaleString("en-IN")}</h2>
                    <small>Money spent</small>
                </div>

                <div className="report-card lent-card">
                    <p>Money Lent</p>
                    <h2>₹{totalLent.toLocaleString("en-IN")}</h2>
                    <small>Money given to others</small>
                </div>

                <div className="report-card borrowed-card">
                    <p>Money Borrowed</p>
                    <h2>₹{totalBorrowed.toLocaleString("en-IN")}</h2>
                    <small>Money received as loan</small>
                </div>

            </div>

            <div className="report-income-details">

                <h3>Income Breakdown</h3>

                <div className="report-detail-row">
                    <span>Salary</span>
                    <strong>₹{totalSalary.toLocaleString("en-IN")}</strong>
                </div>

                <div className="report-detail-row">
                    <span>Other Income</span>
                    <strong>₹{totalOtherIncome.toLocaleString("en-IN")}</strong>
                </div>

                <div className="report-detail-row">
                    <span>Total Income</span>
                    <strong>₹{totalIncome.toLocaleString("en-IN")}</strong>
                </div>

            </div>

            <div className="report-income-details">

                <h3>Cash Balance</h3>

                <div className="report-detail-row">
                    <span>Remaining after expenses</span>
                    <strong>₹{remainingBalance.toLocaleString("en-IN")}</strong>
                </div>

                <div className="report-detail-row">
                    <span>Money Lent</span>
                    <strong className="report-negative">
                        - ₹{totalLent.toLocaleString("en-IN")}
                    </strong>
                </div>

                <div className="report-detail-row">
                    <span>Money Borrowed</span>
                    <strong className="report-positive">
                        + ₹{totalBorrowed.toLocaleString("en-IN")}
                    </strong>
                </div>

                <div className="report-detail-row final-balance">
                    <span>Cash Balance</span>
                    <strong>₹{cashBalance.toLocaleString("en-IN")}</strong>
                </div>

            </div>

            <div className="report-download">

                <h3>Download Report</h3>

                <p>
                    Download your {reportType.toLowerCase()} financial report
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

        </div>

    );

}

export default Reports;
