import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, TextInput, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/axiosInstance';
import common, { colors } from '../styles/commonStyles';
import { ChipSelect, SmallButton } from '../components/FormControls';
import { formatMoney, dayOf, apiError } from '../utils/format';

const TYPE_FILTERS = ['All', 'Income', 'Expense', 'Loans'];

// Builds one combined, newest-first list from the four data sources.
const buildTransactions = ({ salaries, otherIncome, expenses, loans }) => {
  const list = [];
  salaries.forEach((s) =>
    list.push({ id: s._id, title: 'Salary', category: 'Salary', type: 'Income', amount: Number(s.amount), date: s.date })
  );
  otherIncome.forEach((i) =>
    list.push({ id: i._id, title: i.description, category: 'Other Income', type: 'Income', amount: Number(i.amount), date: i.date })
  );
  expenses.forEach((e) =>
    list.push({ id: e._id, title: e.description || e.category, category: e.category, type: 'Expense', amount: Number(e.amount), date: e.date })
  );
  loans.forEach((l) =>
    list.push({
      id: l._id,
      title: l.personName,
      category: l.loanType === 'Lent' ? 'Money Lent' : 'Money Borrowed',
      type: l.loanType,
      amount: Number(l.amount),
      date: l.date,
    })
  );
  return list.sort((a, b) => new Date(b.date) - new Date(a.date));
};

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [salaryRes, incomeRes, expenseRes, loanRes] = await Promise.all([
        api.get('/api/salary/all'),
        api.get('/api/other-income/all'),
        api.get('/api/expense/all'),
        api.get('/api/loan/all'),
      ]);
      setTransactions(
        buildTransactions({
          salaries: salaryRes.data.salaries || [],
          otherIncome: incomeRes.data.otherIncome || [],
          expenses: expenseRes.data.expenses || [],
          loans: loanRes.data.loans || [],
        })
      );
      setMessage('');
    } catch (e) {
      setMessage(apiError(e, 'Unable to load transactions'));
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

  const categories = useMemo(() => ['All', ...new Set(transactions.map((t) => t.category))], [transactions]);

  const filtered = transactions.filter((t) => {
    const typeMatch =
      typeFilter === 'All' ||
      (typeFilter === 'Income' && t.type === 'Income') ||
      (typeFilter === 'Expense' && t.type === 'Expense') ||
      (typeFilter === 'Loans' && (t.type === 'Lent' || t.type === 'Borrowed'));
    const categoryMatch = categoryFilter === 'All' || t.category === categoryFilter;
    const text = search.trim().toLowerCase();
    const searchMatch =
      !text || String(t.title || '').toLowerCase().includes(text) || String(t.category || '').toLowerCase().includes(text);
    const minMatch = minAmount === '' || t.amount >= Number(minAmount);
    const maxMatch = maxAmount === '' || t.amount <= Number(maxAmount);
    return typeMatch && categoryMatch && searchMatch && minMatch && maxMatch;
  });

  let totalIncome = 0;
  let totalExpense = 0;
  filtered.forEach((t) => {
    if (t.type === 'Income') totalIncome += t.amount;
    else if (t.type === 'Expense') totalExpense += t.amount;
  });

  const clearFilters = () => {
    setTypeFilter('All');
    setSearch('');
    setCategoryFilter('All');
    setMinAmount('');
    setMaxAmount('');
  };

  const amountColor = (type) => (type === 'Income' ? colors.income : type === 'Expense' ? colors.expense : colors.loan);
  const amountSign = (type) => (type === 'Income' ? '+ ' : type === 'Expense' ? '- ' : '');

  return (
    <ScrollView
      contentContainerStyle={common.container}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={common.title}>Transactions</Text>
      <Text style={common.subtitle}>View all your financial activities</Text>

      <View style={common.summaryRow}>
        <View style={common.summaryCard}>
          <Text style={common.summaryLabel}>Income</Text>
          <Text style={[common.summaryValue, { color: colors.income }]}>{formatMoney(totalIncome)}</Text>
        </View>
        <View style={common.summaryCard}>
          <Text style={common.summaryLabel}>Expenses</Text>
          <Text style={[common.summaryValue, { color: colors.expense }]}>{formatMoney(totalExpense)}</Text>
        </View>
      </View>

      {message ? <Text style={common.banner}>{message}</Text> : null}

      <View style={common.card}>
        <ChipSelect options={TYPE_FILTERS} value={typeFilter} onChange={setTypeFilter} />
        <TextInput
          style={common.input}
          placeholder="⌕  Search name or category..."
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
        />

        <TouchableOpacity onPress={() => setShowFilters((v) => !v)} style={{ marginTop: 12 }}>
          <Text style={[common.label, { marginBottom: 0 }]}>{showFilters ? '▾ Hide filters' : '▸ More filters'}</Text>
        </TouchableOpacity>

        {showFilters ? (
          <View style={{ marginTop: 12 }}>
            <ChipSelect label="Category" options={categories} value={categoryFilter} onChange={setCategoryFilter} />
            <View style={common.row}>
              <View style={{ flex: 1 }}>
                <Text style={common.label}>Min amount</Text>
                <TextInput
                  style={common.input}
                  keyboardType="numeric"
                  placeholder="Min ₹"
                  placeholderTextColor={colors.muted}
                  value={minAmount}
                  onChangeText={setMinAmount}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={common.label}>Max amount</Text>
                <TextInput
                  style={common.input}
                  keyboardType="numeric"
                  placeholder="Max ₹"
                  placeholderTextColor={colors.muted}
                  value={maxAmount}
                  onChangeText={setMaxAmount}
                />
              </View>
            </View>
          </View>
        ) : null}

        <View style={[common.row, { justifyContent: 'space-between', marginTop: 14 }]}>
          <Text style={common.itemMeta}>{filtered.length} transactions found</Text>
          <SmallButton title="Clear Filters" onPress={clearFilters} />
        </View>
      </View>

      <View style={common.card}>
        <Text style={common.sectionHeader}>Transaction History</Text>
        {filtered.length === 0 ? (
          <Text style={common.emptyText}>No transactions found</Text>
        ) : (
          filtered.map((t, index) => (
            <View key={`${t.type}-${t.id}-${index}`} style={common.listItem}>
              <View style={common.listItemLeft}>
                <Text style={common.itemTitle}>{t.title}</Text>
                <Text style={common.itemMeta}>{t.category}</Text>
                <Text style={common.itemMeta}>{dayOf(t.date)}</Text>
              </View>
              <View style={common.listItemRight}>
                <Text style={[common.itemAmount, { color: amountColor(t.type) }]}>
                  {amountSign(t.type)}
                  {formatMoney(t.amount)}
                </Text>
                <Text style={common.itemMeta}>{t.type}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
