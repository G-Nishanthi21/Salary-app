
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator
} from 'react-native';

import api from '../api/axiosInstance';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as FileSystem from 'expo-file-system/legacy';
import styles from '../styles/reportsScreenStyles';

export default function ReportsScreen() {
  const [reportType, setReportType] = useState('Monthly');
  const [selectedDate, setSelectedDate] = useState(
    new Date().getFullYear() + '-' +
    String(new Date().getMonth() + 1).padStart(2, '0') + '-' +
    String(new Date().getDate()).padStart(2, '0')
  );

  const [salaryHistory, setSalaryHistory] = useState([]);
  const [otherIncome, setOtherIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loans, setLoans] = useState([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getReportData();
  }, []);

  const getReportData = async () => {
    try {
      setLoading(true);
      setMessage('');

      const salaryResponse = await api.get('/api/salary/all');
      const incomeResponse = await api.get('/api/other-income/all');
      const expenseResponse = await api.get('/api/expense/all');
      const loanResponse = await api.get('/api/loan/all');

      if (salaryResponse.data.salaries) {
        setSalaryHistory(salaryResponse.data.salaries);
      }

      if (incomeResponse.data.otherIncome) {
        setOtherIncome(incomeResponse.data.otherIncome);
      }

      if (expenseResponse.data.expenses) {
        setExpenses(expenseResponse.data.expenses);
      }

      if (loanResponse.data.loans) {
        setLoans(loanResponse.data.loans);
      }

    } catch (e) {
      if (e.response && e.response.data && e.response.data.message) {
        setMessage(e.response.data.message);
      } else {
        setMessage('Unable to load financial report');
      }
    } finally {
      setLoading(false);
    }
  };

  const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const parts = value.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const date = new Date(year, month - 1, day);

    return (
      year >= 1000 &&
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  };

  const checkDate = (date) => {
    if (!date || !isValidDate(String(date).substring(0, 10))) {
      return false;
    }

    const transactionDate = String(date).substring(0, 10);

    if (reportType === 'Daily') {
      return transactionDate === selectedDate;
    }

    if (reportType === 'Monthly') {
      return transactionDate.substring(0, 7) === selectedDate.substring(0, 7);
    }

    if (reportType === 'Yearly') {
      return transactionDate.substring(0, 4) === selectedDate.substring(0, 4);
    }

    return false;
  };

  let totalSalary = 0;
  let totalOtherIncome = 0;
  let totalExpenses = 0;
  let totalLent = 0;
  let totalBorrowed = 0;

  let salaryList = [];
  let otherIncomeList = [];
  let expenseList = [];
  let loanList = [];

  salaryHistory.forEach((item) => {
    if (checkDate(item.date)) {
      totalSalary = totalSalary + Number(item.amount || 0);
      salaryList.push(item);
    }
  });

  otherIncome.forEach((item) => {
    if (checkDate(item.date)) {
      totalOtherIncome = totalOtherIncome + Number(item.amount || 0);
      otherIncomeList.push(item);
    }
  });

  expenses.forEach((item) => {
    if (checkDate(item.date)) {
      totalExpenses = totalExpenses + Number(item.amount || 0);
      expenseList.push(item);
    }
  });

  loans.forEach((item) => {
    if (checkDate(item.date)) {
      loanList.push(item);

      if (item.loanType === 'Lent') {
        totalLent = totalLent + Number(item.amount || 0);
      }

      if (item.loanType === 'Borrowed') {
        totalBorrowed = totalBorrowed + Number(item.amount || 0);
      }
    }
  });

  const totalIncome = totalSalary + totalOtherIncome;
  const remainingBalance = totalIncome - totalExpenses;
  const cashBalance = remainingBalance - totalLent + totalBorrowed;

  let transactions = [];

  salaryList.forEach((item) => {
    transactions.push({
      type: 'Salary',
      description: 'Salary Income',
      amount: Number(item.amount || 0),
      date: item.date
    });
  });

  otherIncomeList.forEach((item) => {
    transactions.push({
      type: 'Other Income',
      description: item.description,
      amount: Number(item.amount || 0),
      date: item.date
    });
  });

  expenseList.forEach((item) => {
    transactions.push({
      type: 'Expense',
      description: item.description || item.category,
      amount: Number(item.amount || 0),
      date: item.date
    });
  });

  loanList.forEach((item) => {
    transactions.push({
      type: item.loanType,
      description: item.person,
      amount: Number(item.amount || 0),
      date: item.date
    });
  });

  const getPeriodName = () => {
    if (reportType === 'Daily') {
      return selectedDate;
    }

    if (reportType === 'Monthly') {
      return selectedDate.substring(0, 7);
    }

    return selectedDate.substring(0, 4);
  };

  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString('en-IN');
  };

  const getDate = (date) => {
    if (!date) {
      return '';
    }

    return String(date).substring(0, 10);
  };

  const escapeHTML = (value) => {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  const downloadPDF = async () => {
    try {
      setError('');

      let transactionRows = '';

      transactions.forEach((item) => {
        transactionRows += `
          <tr>
            <td>${escapeHTML(getDate(item.date))}</td>
            <td>${escapeHTML(item.type)}</td>
            <td>${escapeHTML(item.description)}</td>
            <td>Rs. ${formatAmount(item.amount)}</td>
          </tr>
        `;
      });

      const html = `
        <html>
          <head>
            <style>
              body {
                font-family: Arial;
                padding: 25px;
                color: #4B172D;
              }
              h1, h2 {
                color: #4B172D;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 15px;
              }
              th, td {
                border: 1px solid #D5BBA7;
                padding: 9px;
                text-align: left;
              }
              th {
                background: #E8D5C3;
              }
            </style>
          </head>
          <body>
            <h1>My Finance Report</h1>
            <p>Report Type: ${reportType}</p>
            <p>Period: ${getPeriodName()}</p>

            <h2>Financial Summary</h2>
            <p>Total Salary: Rs. ${formatAmount(totalSalary)}</p>
            <p>Other Income: Rs. ${formatAmount(totalOtherIncome)}</p>
            <p>Total Income: Rs. ${formatAmount(totalIncome)}</p>
            <p>Total Expenses: Rs. ${formatAmount(totalExpenses)}</p>
            <p>Remaining Balance: Rs. ${formatAmount(remainingBalance)}</p>
            <p>Money Lent: Rs. ${formatAmount(totalLent)}</p>
            <p>Money Borrowed: Rs. ${formatAmount(totalBorrowed)}</p>
            <h2>Cash Balance: Rs. ${formatAmount(cashBalance)}</h2>

            <h2>Transaction Details</h2>
            <table>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description</th>
                <th>Amount</th>
              </tr>
              ${transactionRows}
            </table>
          </body>
        </html>
      `;

      const result = await Print.printToFileAsync({ html: html });

      await Sharing.shareAsync(result.uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Share Finance Report'
      });

      setMessage('PDF report created successfully');

    } catch (e) {
      setError('Unable to create PDF report');
    }
  };

  const downloadExcel = async () => {
    try {
      setError('');

      const summaryData = [
        ['My Finance Report'],
        ['Report Type', reportType],
        ['Period', getPeriodName()],
        [],
        ['Financial Summary', 'Amount'],
        ['Total Salary', totalSalary],
        ['Other Income', totalOtherIncome],
        ['Total Income', totalIncome],
        ['Total Expenses', totalExpenses],
        ['Remaining Balance', remainingBalance],
        ['Money Lent', totalLent],
        ['Money Borrowed', totalBorrowed],
        ['Cash Balance', cashBalance]
      ];

      const transactionData = [
        ['Date', 'Type', 'Description', 'Amount']
      ];

      transactions.forEach((item) => {
        transactionData.push([
          getDate(item.date),
          item.type,
          item.description || '',
          item.amount
        ]);
      });

      const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
      const transactionSheet = XLSX.utils.aoa_to_sheet(transactionData);

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
      XLSX.utils.book_append_sheet(workbook, transactionSheet, 'Transactions');

      const excelBase64 = XLSX.write(workbook, {
        bookType: 'xlsx',
        type: 'base64'
      });

      const fileUri = FileSystem.documentDirectory + 'Finance-Report.xlsx';

      await FileSystem.writeAsStringAsync(
        fileUri,
        excelBase64,
        {
          encoding: FileSystem.EncodingType.Base64
        }
      );

      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dialogTitle: 'Share Excel Report'
      });

      setMessage('Excel report created successfully');

    } catch (e) {
      setError('Unable to create Excel report');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4B172D" />
        <Text style={styles.loadingText}>Loading financial report...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Reports & Insights</Text>
        <Text style={styles.subtitle}>
          Understand your financial activities
        </Text>
      </View>

      <View style={styles.filterCard}>
        <Text style={styles.sectionTitle}>Report Period</Text>

        <View style={styles.periodRow}>
          {['Daily', 'Monthly', 'Yearly'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.periodButton,
                reportType === type && styles.activePeriodButton
              ]}
              onPress={() => {
                setReportType(type);
                setError('');
              }}
            >
              <Text
                style={[
                  styles.periodText,
                  reportType === type && styles.activePeriodText
                ]}
              >
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.inputLabel}>Select Date (YYYY-MM-DD)</Text>

        <TextInput
          value={selectedDate}
          onChangeText={(value) => {
            setSelectedDate(value);
            setError('');
            setMessage('');
          }}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#795D69"
          style={styles.dateInput}
        />

        {!isValidDate(selectedDate) ? (
          <Text style={styles.error}>Please enter a valid date</Text>
        ) : null}

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={getReportData}
        >
          <Text style={styles.refreshButtonText}>Refresh Report Data</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>
          Remaining Balance After Expenses
        </Text>
        <Text style={styles.balanceAmount}>
          ₹{formatAmount(remainingBalance)}
        </Text>
        <Text style={styles.balanceNote}>
          Total Income - Total Expenses
        </Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={[styles.summaryCard, styles.incomeCard]}>
          <Text style={styles.cardLabel}>Total Income</Text>
          <Text style={styles.cardAmount}>₹{formatAmount(totalIncome)}</Text>
          <Text style={styles.cardNote}>Salary + Other Income</Text>
        </View>

        <View style={[styles.summaryCard, styles.expenseCard]}>
          <Text style={styles.cardLabel}>Total Expenses</Text>
          <Text style={styles.cardAmount}>₹{formatAmount(totalExpenses)}</Text>
          <Text style={styles.cardNote}>Money spent</Text>
        </View>

        <View style={[styles.summaryCard, styles.lentCard]}>
          <Text style={styles.cardLabel}>Money Lent</Text>
          <Text style={styles.cardAmount}>₹{formatAmount(totalLent)}</Text>
          <Text style={styles.cardNote}>Money given to others</Text>
        </View>

        <View style={[styles.summaryCard, styles.borrowedCard]}>
          <Text style={styles.cardLabel}>Money Borrowed</Text>
          <Text style={styles.cardAmount}>₹{formatAmount(totalBorrowed)}</Text>
          <Text style={styles.cardNote}>Money received as loan</Text>
        </View>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionTitle}>Income Breakdown</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Salary</Text>
          <Text style={styles.detailAmount}>₹{formatAmount(totalSalary)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Other Income</Text>
          <Text style={styles.detailAmount}>₹{formatAmount(totalOtherIncome)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Total Income</Text>
          <Text style={styles.detailAmount}>₹{formatAmount(totalIncome)}</Text>
        </View>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionTitle}>Cash Balance</Text>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Remaining after expenses</Text>
          <Text style={styles.detailAmount}>₹{formatAmount(remainingBalance)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Money Lent</Text>
          <Text style={styles.negativeAmount}>- ₹{formatAmount(totalLent)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Money Borrowed</Text>
          <Text style={styles.positiveAmount}>+ ₹{formatAmount(totalBorrowed)}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Cash Balance</Text>
          <Text style={styles.finalAmount}>₹{formatAmount(cashBalance)}</Text>
        </View>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionTitle}>Transaction Details</Text>

        {transactions.length === 0 ? (
          <Text style={styles.emptyText}>
            No transactions found for this period.
          </Text>
        ) : (
          transactions.map((item, index) => (
            <View style={styles.transactionRow} key={index}>
              <View style={styles.transactionInfo}>
                <Text style={styles.transactionType}>{item.type}</Text>
                <Text style={styles.transactionDescription}>
                  {item.description || '-'}
                </Text>
                <Text style={styles.transactionDate}>{getDate(item.date)}</Text>
              </View>

              <Text style={styles.transactionAmount}>
                ₹{formatAmount(item.amount)}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.downloadCard}>
        <Text style={styles.sectionTitle}>Download Report</Text>

        <Text style={styles.downloadSubtitle}>
          Download your {reportType.toLowerCase()} financial report
        </Text>

        <TouchableOpacity
          style={styles.pdfButton}
          onPress={downloadPDF}
        >
          <Text style={styles.downloadButtonText}>↓ Download PDF</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.excelButton}
          onPress={downloadExcel}
        >
          <Text style={styles.downloadButtonText}>↓ Download Excel</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </ScrollView>
  );
}
