import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/axiosInstance';
import common from '../styles/commonStyles';
import { Field, DateField, ChipSelect, PrimaryButton, SmallButton } from '../components/FormControls';
import { formatMoney, getTodayDate, isValidDate, getNextDate, dayOf, apiError } from '../utils/format';

const CATEGORIES = ['Food', 'Petrol', 'Shopping', 'Travel', 'Bills', 'Other'];
const FREQUENCIES = ['Weekly', 'Monthly'];

export default function ExpensesScreen() {
  const [expenses, setExpenses] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  // Add expense form
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayDate());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Regular payment form
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recCategory, setRecCategory] = useState('Bills');
  const [frequency, setFrequency] = useState('Monthly');
  const [startDate, setStartDate] = useState('');
  const [recError, setRecError] = useState('');
  const [recSaving, setRecSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [expenseRes, recurringRes] = await Promise.all([
        api.get('/api/expense/all'),
        api.get('/api/recurring-expense/all'),
      ]);
      setExpenses(expenseRes.data.expenses || []);
      setRecurring(recurringRes.data.recurringExpenses || []);
      setMessage('');
    } catch (e) {
      setMessage(apiError(e, 'Unable to load expenses'));
    }
  }, []);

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

  const addExpense = async () => {
    if (!amount || !expenseDate) return setError('Please fill all required fields');
    if (Number(amount) <= 0) return setError('Enter a valid expense amount');
    if (!isValidDate(expenseDate)) return setError('Please enter a valid date (YYYY-MM-DD)');

    setSaving(true);
    try {
      const res = await api.post('/api/expense/add', {
        amount: Number(amount),
        category,
        description,
        date: expenseDate,
      });
      setExpenses((prev) => [...prev, res.data.expense]);
      setAmount('');
      setCategory('Food');
      setDescription('');
      setExpenseDate(getTodayDate());
      setError('');
    } catch (e) {
      setError(apiError(e, 'Unable to add expense'));
    } finally {
      setSaving(false);
    }
  };

  const deleteExpense = (expense) => {
    Alert.alert('Delete expense', `Delete ${expense.category} expense of ${formatMoney(expense.amount)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/expense/delete/${expense._id}`);
            setExpenses((prev) => prev.filter((item) => item._id !== expense._id));
          } catch (e) {
            setMessage(apiError(e, 'Unable to delete expense'));
          }
        },
      },
    ]);
  };

  const addRecurring = async () => {
    if (!recName.trim() || !recAmount || !startDate) return setRecError('Please fill all required fields');
    if (Number(recAmount) <= 0) return setRecError('Enter a valid amount');
    if (!isValidDate(startDate)) return setRecError('Please enter a valid date (YYYY-MM-DD)');

    setRecSaving(true);
    try {
      const res = await api.post('/api/recurring-expense/add', {
        paymentName: recName.trim(),
        amount: Number(recAmount),
        category: recCategory,
        frequency,
        startDate,
        nextPaymentDate: startDate,
        description: recName.trim(),
      });
      setRecurring((prev) => [...prev, res.data.recurringExpense]);
      setRecName('');
      setRecAmount('');
      setRecCategory('Bills');
      setFrequency('Monthly');
      setStartDate('');
      setRecError('');
    } catch (e) {
      setRecError(apiError(e, 'Unable to add regular expense'));
    } finally {
      setRecSaving(false);
    }
  };

  // Records today's payment as an expense, then moves the schedule to the next due date.
  const markAsPaid = async (item) => {
    try {
      const expenseRes = await api.post('/api/expense/add', {
        amount: Number(item.amount),
        category: item.category,
        description: `${item.paymentName} (Recurring)`,
        date: getTodayDate(),
      });
      setExpenses((prev) => [...prev, expenseRes.data.expense]);
    } catch (e) {
      setMessage(apiError(e, 'Unable to mark payment as paid'));
      return;
    }

    try {
      const nextPaymentDate = getNextDate(dayOf(item.nextPaymentDate), item.frequency);
      const res = await api.put(`/api/recurring-expense/update/${item._id}`, { nextPaymentDate });
      setRecurring((prev) => prev.map((r) => (r._id === item._id ? res.data.recurringExpense : r)));
    } catch (e) {
      setMessage('Expense added, but the payment schedule could not be updated');
    }
  };

  const deleteRecurring = (item) => {
    Alert.alert('Delete regular payment', `Stop tracking "${item.paymentName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/recurring-expense/delete/${item._id}`);
            setRecurring((prev) => prev.filter((r) => r._id !== item._id));
          } catch (e) {
            setMessage(apiError(e, 'Unable to delete regular payment'));
          }
        },
      },
    ]);
  };

  const today = getTodayDate();
  const currentMonth = today.substring(0, 7);
  const totalExpense = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const monthExpense = expenses
    .filter((e) => dayOf(e.date).substring(0, 7) === currentMonth)
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={common.container}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={common.title}>Expenses</Text>
        <Text style={common.subtitle}>Track your daily expenses</Text>

        <View style={common.summaryRow}>
          <View style={common.summaryCard}>
            <Text style={common.summaryLabel}>Total Expenses</Text>
            <Text style={common.summaryValue}>{formatMoney(totalExpense)}</Text>
          </View>
          <View style={common.summaryCard}>
            <Text style={common.summaryLabel}>This Month</Text>
            <Text style={common.summaryValue}>{formatMoney(monthExpense)}</Text>
          </View>
        </View>

        {message ? <Text style={common.banner}>{message}</Text> : null}

        <View style={common.card}>
          <Text style={common.sectionHeader}>Add New Expense</Text>
          <Field
            label="Amount"
            placeholder="Enter amount"
            keyboardType="numeric"
            value={amount}
            onChangeText={(t) => { setAmount(t); setError(''); }}
          />
          <ChipSelect label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
          <Field label="Description" placeholder="Enter description" value={description} onChangeText={setDescription} />
          <DateField label="Expense Date" value={expenseDate} onChangeText={(t) => { setExpenseDate(t); setError(''); }} />
          {error ? <Text style={common.error}>{error}</Text> : null}
          <PrimaryButton title="Add Expense" onPress={addExpense} loading={saving} />
        </View>

        <View style={common.card}>
          <Text style={common.sectionHeader}>Regular Expenses ↻</Text>
          <Text style={common.sectionHint}>Rent, bills and other repeating payments</Text>
          <Field
            label="Payment Name"
            placeholder="Example: House Rent"
            value={recName}
            onChangeText={(t) => { setRecName(t); setRecError(''); }}
          />
          <Field
            label="Amount"
            placeholder="Enter amount"
            keyboardType="numeric"
            value={recAmount}
            onChangeText={(t) => { setRecAmount(t); setRecError(''); }}
          />
          <ChipSelect label="Category" options={CATEGORIES} value={recCategory} onChange={setRecCategory} />
          <ChipSelect label="Frequency" options={FREQUENCIES} value={frequency} onChange={setFrequency} />
          <DateField label="First Payment Date" value={startDate} onChangeText={(t) => { setStartDate(t); setRecError(''); }} />
          {recError ? <Text style={common.error}>{recError}</Text> : null}
          <PrimaryButton title="Add Regular Expense" onPress={addRecurring} loading={recSaving} />

          <Text style={[common.sectionHeader, { marginTop: 20, marginBottom: 0 }]}>Payment Schedule</Text>
          {recurring.length === 0 ? (
            <Text style={common.emptyText}>No regular payments added</Text>
          ) : (
            recurring.map((item) => {
              const nextDate = dayOf(item.nextPaymentDate);
              const isDue = nextDate <= today;
              return (
                <View key={item._id} style={common.listItem}>
                  <View style={common.listItemLeft}>
                    <Text style={common.itemTitle}>{item.paymentName}</Text>
                    <Text style={common.itemMeta}>{item.category} • {item.frequency}</Text>
                    <Text style={common.itemMeta}>Next due: {nextDate}</Text>
                    <Text style={[common.badge, isDue ? common.badgeWarning : common.badgeOk]}>
                      {isDue ? 'Due' : 'Upcoming'}
                    </Text>
                  </View>
                  <View style={common.listItemRight}>
                    <Text style={common.itemAmount}>{formatMoney(item.amount)}</Text>
                    <SmallButton title="Mark as Paid" onPress={() => markAsPaid(item)} />
                    <SmallButton title="Delete" danger onPress={() => deleteRecurring(item)} />
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={common.card}>
          <Text style={common.sectionHeader}>Expense History</Text>
          {sortedExpenses.length === 0 ? (
            <Text style={common.emptyText}>No expenses found</Text>
          ) : (
            sortedExpenses.map((expense) => (
              <View key={expense._id} style={common.listItem}>
                <View style={common.listItemLeft}>
                  <Text style={common.itemTitle}>{expense.category}</Text>
                  {expense.description ? <Text style={common.itemMeta}>{expense.description}</Text> : null}
                  <Text style={common.itemMeta}>{dayOf(expense.date)}</Text>
                </View>
                <View style={common.listItemRight}>
                  <Text style={common.itemAmount}>- {formatMoney(expense.amount)}</Text>
                  <SmallButton title="Delete" danger onPress={() => deleteExpense(expense)} />
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
