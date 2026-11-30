import React, { useState, useEffect, useContext, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/axiosInstance';
import { AuthContext } from '../navigation/AppNavigator';
import dashboardStyles from '../styles/dashboardStyles';

export default function DashboardScreen({ navigation }) {
  const [salaryHistory, setSalaryHistory] = useState([]);
  const [otherIncome, setOtherIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loans, setLoans] = useState([]);

  const [monthlyBudget, setMonthlyBudget] = useState(Number('0'));
  const [budgetInput, setBudgetInput] = useState('');
  const [budgetError, setBudgetError] = useState('');

  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [salaryRes, incomeRes, expenseRes, loanRes] = await Promise.all([
        api.get('/api/salary/all'),
        api.get('/api/other-income/all'),
        api.get('/api/expense/all'),
        api.get('/api/loan/all'),
      ]);
      setSalaryHistory(salaryRes.data.salaries || []);
      setOtherIncome(incomeRes.data.otherIncome || []);
      setExpenses(expenseRes.data.expenses || []);
      setLoans(loanRes.data.loans || []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Reload whenever the dashboard is opened, so changes made on other screens show up.
  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Load budget from storage on mount
  useEffect(() => {
    const loadBudget = async () => {
      const saved = await AsyncStorage.getItem('monthlyBudget');
      if (saved) setMonthlyBudget(Number(saved));
    };
    loadBudget();
  }, []);

  // Save budget when changed
  useEffect(() => {
    AsyncStorage.setItem('monthlyBudget', String(monthlyBudget));
  }, [monthlyBudget]);

  const today = new Date();
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  let totalSalary = 0;
  let totalOtherIncome = 0;
  let totalExpenses = 0;
  let totalLent = 0;
  let totalBorrowed = 0;
  let monthlyExpenses = 0;

  salaryHistory.forEach(s => (totalSalary += Number(s.amount)));
  otherIncome.forEach(i => (totalOtherIncome += Number(i.amount)));
  expenses.forEach(exp => {
    totalExpenses += Number(exp.amount);
    if (exp.date && String(exp.date).substring(0, 7) === currentMonth) {
      monthlyExpenses += Number(exp.amount);
    }
  });
  loans.forEach(loan => {
    if (loan.status === 'Pending') {
      const remaining = Number(loan.amount) - Number(loan.paidAmount || 0);
      if (loan.loanType === 'Lent') totalLent += remaining;
      else if (loan.loanType === 'Borrowed') totalBorrowed += remaining;
    }
  });

  const totalIncome = totalSalary + totalOtherIncome;
  const availableBalance = totalIncome - totalExpenses - totalLent + totalBorrowed;
  const remainingBudget = monthlyBudget - monthlyExpenses;
  let budgetPercentage = 0;
  if (monthlyBudget > 0) budgetPercentage = (monthlyExpenses / monthlyBudget) * 100;
  if (budgetPercentage > 100) budgetPercentage = 100;

  const saveBudget = async () => {
    if (!budgetInput || Number(budgetInput) <= 0) {
      setBudgetError('Please enter a valid budget amount');
    } else {
      const val = Number(budgetInput);
      setMonthlyBudget(val);
      await AsyncStorage.setItem('monthlyBudget', String(val));
      setBudgetError('');
    }
  };

  const authContext = useContext(AuthContext);

  const handleLogout = () => authContext.signOut();

  const recentExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  return (
    <ScrollView
      contentContainerStyle={dashboardStyles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={dashboardStyles.welcomeBox}>
        <View>
          <Text style={dashboardStyles.smallTitle}>OVERVIEW</Text>
          <Text style={dashboardStyles.title}>My Dashboard</Text>
          <Text>Track your money, manage your future.</Text>
        </View>
        <View style={dashboardStyles.dateBox}>
          <Text>▦ {today.toLocaleDateString('en-IN')}</Text>
        </View>
      </View>

      <View style={dashboardStyles.balanceCard}>
        <View style={dashboardStyles.balanceTop}>
          <Text>◈ Total Balance</Text>
          <Text style={dashboardStyles.balanceStatus}>My Wallet</Text>
        </View>
        <Text style={dashboardStyles.balanceAmount}>₹{availableBalance.toLocaleString('en-IN')}</Text>
        <Text>Your available cash balance</Text>
        <View style={dashboardStyles.balanceBottom}>
          <View>
            <Text>↗</Text>
            <Text>Income ₹{totalIncome.toLocaleString('en-IN')}</Text>
          </View>
          <View>
            <Text>↘</Text>
            <Text>Expenses ₹{totalExpenses.toLocaleString('en-IN')}</Text>
          </View>
        </View>
      </View>

      <Text style={dashboardStyles.sectionHeading}>Financial Summary</Text>
      <View style={dashboardStyles.cardsRow}>
        <View style={[dashboardStyles.card, dashboardStyles.incomeCard]}>
          <Text style={dashboardStyles.cardIcon}>↗</Text>
          <Text>Total Income</Text>
          <Text style={dashboardStyles.cardValue}>₹{totalIncome.toLocaleString('en-IN')}</Text>
          <Text>Salary + Other Income</Text>
        </View>
        <View style={[dashboardStyles.card, dashboardStyles.expenseCard]}>
          <Text style={dashboardStyles.cardIcon}>↘</Text>
          <Text>Total Expenses</Text>
          <Text style={dashboardStyles.cardValue}>₹{totalExpenses.toLocaleString('en-IN')}</Text>
          <Text>Your total spending</Text>
        </View>
        <View style={[dashboardStyles.card, dashboardStyles.lentCard]}>
          <Text style={dashboardStyles.cardIcon}>↗</Text>
          <Text>Money Lent</Text>
          <Text style={dashboardStyles.cardValue}>₹{totalLent.toLocaleString('en-IN')}</Text>
          <Text>Pending to receive</Text>
        </View>
        <View style={[dashboardStyles.card, dashboardStyles.borrowedCard]}>
          <Text style={dashboardStyles.cardIcon}>↙</Text>
          <Text>Money Borrowed</Text>
          <Text style={dashboardStyles.cardValue}>₹{totalBorrowed.toLocaleString('en-IN')}</Text>
          <Text>Pending to repay</Text>
        </View>
      </View>

      {/* Monthly Budget Section */}
      <View style={dashboardStyles.budgetSection}>
        <View style={dashboardStyles.budgetHeader}>
          <View>
            <Text style={dashboardStyles.budgetTitle}>Monthly Budget</Text>
            <Text>Manage your monthly spending limit</Text>
          </View>
          <Text>₹</Text>
        </View>
        <View style={dashboardStyles.budgetInputArea}>
          <TextInput
            placeholder="Enter monthly budget"
            placeholderTextColor="#795D69"
            keyboardType="numeric"
            value={budgetInput}
            onChangeText={setBudgetInput}
            style={dashboardStyles.budgetInput}
          />
          <TouchableOpacity onPress={saveBudget} style={dashboardStyles.budgetButton}>
            <Text>Save Budget</Text>
          </TouchableOpacity>
        </View>
        {budgetError ? <Text style={dashboardStyles.budgetError}>{budgetError}</Text> : null}
        {monthlyBudget === 0 ? (
          <View style={dashboardStyles.budgetEmpty}>
            <Text>Set Your Monthly Budget</Text>
            <Text>Enter an amount to start tracking your monthly expenses.</Text>
          </View>
        ) : (
          <View style={dashboardStyles.budgetDetails}>
            <View style={dashboardStyles.budgetRow}>
              <View>
                <Text>Monthly Budget</Text>
                <Text>₹{monthlyBudget.toLocaleString('en-IN')}</Text>
              </View>
              <View>
                <Text>Spent This Month</Text>
                <Text>₹{monthlyExpenses.toLocaleString('en-IN')}</Text>
              </View>
            </View>
            <View style={dashboardStyles.progressInfo}>
              <Text>Budget Used</Text>
              <Text>{Math.round(budgetPercentage)}%</Text>
            </View>
            <View style={dashboardStyles.progressBar}>
              <View style={[dashboardStyles.progressFill, monthlyExpenses > monthlyBudget && dashboardStyles.progressOver, { width: `${budgetPercentage}%` }]} />
            </View>
            {remainingBudget >= 0 ? (
              <View style={dashboardStyles.budgetRemaining}>
                <Text>Remaining Budget</Text>
                <Text>₹{remainingBudget.toLocaleString('en-IN')}</Text>
              </View>
            ) : (
              <View style={dashboardStyles.budgetWarning}>
                <Text>Budget Exceeded!</Text>
                <Text>You spent ₹{Math.abs(remainingBudget).toLocaleString('en-IN')} more than your monthly budget.</Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Recent Expenses */}
      <View style={dashboardStyles.recentExpenses}>
        <View style={dashboardStyles.recentHeader}>
          <View>
            <Text style={dashboardStyles.recentTitle}>Recent Expenses</Text>
            <Text>Your latest spending activity</Text>
          </View>
          <Text>↗</Text>
        </View>
        {expenses.length === 0 ? (
          <View style={dashboardStyles.emptyExpenses}>
            <Text>₹</Text>
            <Text>No Expenses Yet</Text>
            <Text>Your spending activity will appear here.</Text>
          </View>
        ) : (
          recentExpenses.map(exp => (
            <View key={exp._id} style={dashboardStyles.expenseItem}>
              <Text style={dashboardStyles.expenseIcon}>₹</Text>
              <View style={dashboardStyles.expenseDetails}>
                <Text>{exp.category}</Text>
                <Text>{exp.description || 'Expense'}</Text>
                <Text>{new Date(exp.date).toLocaleDateString('en-IN')}</Text>
              </View>
              <Text style={dashboardStyles.expenseAmount}>- ₹{Number(exp.amount).toLocaleString('en-IN')}</Text>
            </View>
          ))
        )}
      </View>

      <TouchableOpacity onPress={handleLogout} style={dashboardStyles.logoutButton}>
        <Text style={dashboardStyles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
