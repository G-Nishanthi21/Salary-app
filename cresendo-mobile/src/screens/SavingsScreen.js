import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, FlatList, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';

// Helper to format a Date object as YYYY-MM-DD
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Validate that a string is a proper YYYY-MM-DD date
const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000 || year > 9999) return false;
  const d = new Date(year, month - 1, day);
  return d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day;
};

// Compute the next due date based on frequency
const getNextDate = (dateStr, frequency) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (frequency === 'Weekly') {
    date.setDate(date.getDate() + 7);
  } else {
    // Monthly – keep the same day number, adjust month/year overflow
    let nextMonth = month; // 1‑based month
    let nextYear = year;
    nextMonth += 1;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    const lastDay = new Date(nextYear, nextMonth, 0).getDate();
    const newDay = Math.min(day, lastDay);
    date.setFullYear(nextYear, nextMonth - 1, newDay);
  }
  return formatDate(date);
};

export default function SavingsScreen() {
  const [groupName, setGroupName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState('Weekly');
  const [totalPayments, setTotalPayments] = useState('');
  const [startDate, setStartDate] = useState('');
  const [error, setError] = useState('');
  const [groups, setGroups] = useState([]);

  const resetForm = () => {
    setGroupName('');
    setAmount('');
    setFrequency('Weekly');
    setTotalPayments('');
    setStartDate('');
    setError('');
  };

  const addGroup = () => {
    if (!groupName.trim() || !amount || !totalPayments || !startDate) {
      setError('Please fill all details');
      return;
    }
    if (Number(amount) <= 0 || Number(totalPayments) <= 0) {
      setError('Enter valid amount and total payments');
      return;
    }
    if (!isValidDate(startDate)) {
      setError('Please select a valid date');
      return;
    }
    const newGroup = {
      id: Date.now(),
      name: groupName,
      amount: Number(amount),
      frequency,
      totalPayments: Number(totalPayments),
      paidPayments: 0,
      startDate,
      nextDueDate: startDate,
      payments: [],
    };
    setGroups([...groups, newGroup]);
    resetForm();
  };

  const markAsPaid = (groupId) => {
    const updated = groups.map((g) => {
      if (g.id !== groupId) return g;
      if (g.paidPayments >= g.totalPayments) return g; // already completed
      const payment = {
        id: Date.now(),
        amount: g.amount,
        date: formatDate(new Date()),
      };
      return {
        ...g,
        paidPayments: g.paidPayments + 1,
        nextDueDate: getNextDate(g.nextDueDate, g.frequency),
        payments: [...g.payments, payment],
      };
    });
    setGroups(updated);
  };

  const deleteGroup = (groupId) => {
    Alert.alert('Delete', 'Are you sure you want to delete this group?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => setGroups(groups.filter((g) => g.id !== groupId)),
      },
    ]);
  };

  const renderGroup = ({ item }) => {
    const remainingPayments = item.totalPayments - item.paidPayments;
    const progress = item.totalPayments > 0 ? (item.paidPayments / item.totalPayments) * 100 : 0;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardSubtitle}>{item.frequency} Savings</Text>
          </View>
          <TouchableOpacity onPress={() => deleteGroup(item.id)} style={styles.deleteBtn}>
            <Text style={styles.deleteBtnText}>Delete</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.amountRow}>
          <Text style={styles.amount}>₹{item.amount.toLocaleString('en-IN')}</Text>
        </View>
        <View style={styles.progressBarBackground}>
          <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
        </View>
        <View style={styles.progressInfo}>
          <Text>{item.paidPayments} / {item.totalPayments} payments</Text>
          <Text>{progress.toFixed(0)}% completed</Text>
        </View>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={() => markAsPaid(item.id)}
            disabled={item.paidPayments >= item.totalPayments}
            style={[styles.payBtn, item.paidPayments >= item.totalPayments && styles.payBtnDisabled]}
          >
            <Text style={styles.payBtnText}>Mark as Paid</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Group Savings</Text>
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Group Name"
          value={groupName}
          onChangeText={setGroupName}
        />
        <TextInput
          style={styles.input}
          placeholder="Payment Amount (₹)"
          keyboardType="numeric"
          value={amount}
          onChangeText={setAmount}
        />
        <View style={styles.pickerContainer}>
          <Picker selectedValue={frequency} onValueChange={setFrequency} style={styles.picker}>
            <Picker.Item label="Weekly" value="Weekly" />
            <Picker.Item label="Monthly" value="Monthly" />
          </Picker>
        </View>
        <TextInput
          style={styles.input}
          placeholder={frequency === 'Weekly' ? 'Total Weeks' : 'Total Months'}
          keyboardType="numeric"
          value={totalPayments}
          onChangeText={setTotalPayments}
        />
        <TextInput
          style={styles.input}
          placeholder="First Payment Date (YYYY-MM-DD)"
          value={startDate}
          onChangeText={setStartDate}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <TouchableOpacity onPress={addGroup} style={styles.addBtn}>
          <Text style={styles.addBtnText}>+ Create Group</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.listContainer}>
        {groups.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>No Savings Groups Yet</Text>
            <Text style={styles.emptySubtitle}>Create your first savings group to get started.</Text>
          </View>
        ) : (
          <FlatList data={groups} keyExtractor={(item) => `${item.id}`} renderItem={renderGroup} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 12, textAlign: 'center' },
  form: { marginBottom: 20 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    padding: 10,
    marginBottom: 10,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 4,
    marginBottom: 10,
    overflow: 'hidden',
  },
  picker: { height: 40 },
  addBtn: { backgroundColor: '#0066cc', padding: 12, borderRadius: 4, alignItems: 'center' },
  addBtnText: { color: '#fff', fontWeight: 'bold' },
  error: { color: 'red', marginBottom: 8 },
  listContainer: { flex: 1 },
  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold' },
  emptySubtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 8 },
  card: { backgroundColor: '#f9f9f9', padding: 12, borderRadius: 6, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 18, fontWeight: '600' },
  cardSubtitle: { color: '#555' },
  deleteBtn: { backgroundColor: '#e53935', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 4 },
  deleteBtnText: { color: '#fff', fontSize: 12 },
  amountRow: { marginTop: 8 },
  amount: { fontSize: 16, fontWeight: '500' },
  progressBarBackground: { height: 8, backgroundColor: '#ddd', borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: '#4caf50' },
  progressInfo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  actionsRow: { marginTop: 8, flexDirection: 'row', justifyContent: 'flex-end' },
  payBtn: { backgroundColor: '#0066cc', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4 },
  payBtnDisabled: { backgroundColor: '#aaa' },
  payBtnText: { color: '#fff' },
});
