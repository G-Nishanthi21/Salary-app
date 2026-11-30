import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, ScrollView, RefreshControl, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/axiosInstance';
import common, { colors } from '../styles/commonStyles';
import { Field, DateField, ChipSelect, PrimaryButton, SmallButton } from '../components/FormControls';
import { formatMoney, getTodayDate, isValidDate, dayOf, apiError } from '../utils/format';

const LOAN_TYPES = [
  { label: 'Money Lent', value: 'Lent' },
  { label: 'Money Borrowed', value: 'Borrowed' },
];

const remainingOf = (loan) => Number(loan.amount) - Number(loan.paidAmount || 0);

export default function LoansScreen() {
  const [loans, setLoans] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState('');

  // Add loan form
  const [loanType, setLoanType] = useState('Lent');
  const [personName, setPersonName] = useState('');
  const [amount, setAmount] = useState('');
  const [loanDate, setLoanDate] = useState(getTodayDate());
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Per-loan repayment inputs: { [loanId]: { amount, date, error } }
  const [repayInputs, setRepayInputs] = useState({});
  // Payment being edited: { loanId, paymentId, amount, date, error }
  const [editing, setEditing] = useState(null);

  const loadLoans = useCallback(async () => {
    try {
      const res = await api.get('/api/loan/all');
      setLoans(res.data.loans || []);
      setMessage('');
    } catch (e) {
      setMessage(apiError(e, 'Unable to load loans'));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLoans();
    }, [loadLoans])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLoans();
    setRefreshing(false);
  };

  const replaceLoan = (updated) => setLoans((prev) => prev.map((l) => (l._id === updated._id ? updated : l)));

  const addLoan = async () => {
    if (!personName.trim() || !amount || !loanDate) return setError('Please fill all required fields');
    if (Number(amount) <= 0) return setError('Enter a valid amount');
    if (!isValidDate(loanDate)) return setError('Please enter a valid loan date (YYYY-MM-DD)');
    if (dueDate && !isValidDate(dueDate)) return setError('Please enter a valid due date (YYYY-MM-DD)');
    if (dueDate && dueDate < loanDate) return setError('Due date cannot be before loan date');

    setSaving(true);
    try {
      const payload = {
        loanType,
        personName: personName.trim(),
        amount: Number(amount),
        date: loanDate,
        description,
      };
      if (dueDate) payload.dueDate = dueDate;
      const res = await api.post('/api/loan/add', payload);
      setLoans((prev) => [...prev, res.data.loan]);
      setPersonName('');
      setAmount('');
      setLoanDate(getTodayDate());
      setDueDate('');
      setDescription('');
      setError('');
    } catch (e) {
      setError(apiError(e, 'Unable to add loan'));
    } finally {
      setSaving(false);
    }
  };

  const setRepayField = (loanId, field, value) =>
    setRepayInputs((prev) => ({
      ...prev,
      [loanId]: { ...(prev[loanId] || { date: getTodayDate() }), [field]: value, error: '' },
    }));

  const addRepayment = async (loan) => {
    const input = repayInputs[loan._id] || {};
    const repayAmount = Number(input.amount);
    const repayDate = input.date || getTodayDate();
    const fail = (msg) => setRepayInputs((prev) => ({ ...prev, [loan._id]: { ...input, error: msg } }));

    if (!input.amount || repayAmount <= 0) return fail('Enter a valid amount');
    if (repayAmount > remainingOf(loan)) return fail(`Amount cannot exceed ${formatMoney(remainingOf(loan))}`);
    if (!isValidDate(repayDate)) return fail('Enter a valid date (YYYY-MM-DD)');
    if (repayDate < dayOf(loan.date)) return fail('Date cannot be before the loan date');

    try {
      const res = await api.post(`/api/loan/payment/${loan._id}`, { amount: repayAmount, date: repayDate });
      replaceLoan(res.data.loan);
      setRepayInputs((prev) => ({ ...prev, [loan._id]: { amount: '', date: getTodayDate(), error: '' } }));
    } catch (e) {
      fail(apiError(e, 'Unable to save repayment'));
    }
  };

  const startEdit = (loan, payment) =>
    setEditing({
      loanId: loan._id,
      paymentId: payment._id,
      amount: String(payment.amount),
      date: dayOf(payment.date),
      error: '',
    });

  const saveEdit = async (loan) => {
    const editAmount = Number(editing.amount);
    const fail = (msg) => setEditing((prev) => ({ ...prev, error: msg }));

    if (!editing.amount || editAmount <= 0) return fail('Enter a valid amount');
    if (!isValidDate(editing.date)) return fail('Enter a valid date (YYYY-MM-DD)');
    if (editing.date < dayOf(loan.date)) return fail('Date cannot be before the loan date');

    try {
      const res = await api.put(`/api/loan/payment/${loan._id}/${editing.paymentId}`, {
        amount: editAmount,
        date: editing.date,
      });
      replaceLoan(res.data.loan);
      setEditing(null);
    } catch (e) {
      fail(apiError(e, 'Unable to update payment'));
    }
  };

  const deletePayment = (loan, payment) => {
    Alert.alert('Delete payment', `Delete payment of ${formatMoney(payment.amount)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const res = await api.delete(`/api/loan/payment/${loan._id}/${payment._id}`);
            replaceLoan(res.data.loan);
          } catch (e) {
            setMessage(apiError(e, 'Unable to delete payment'));
          }
        },
      },
    ]);
  };

  const deleteLoan = (loan) => {
    Alert.alert('Delete loan', `Delete the loan record for ${loan.personName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/loan/delete/${loan._id}`);
            setLoans((prev) => prev.filter((l) => l._id !== loan._id));
          } catch (e) {
            setMessage(apiError(e, 'Unable to delete loan'));
          }
        },
      },
    ]);
  };

  let totalLent = 0;
  let totalBorrowed = 0;
  loans.forEach((loan) => {
    if (loan.loanType === 'Lent') totalLent += remainingOf(loan);
    else totalBorrowed += remainingOf(loan);
  });

  const sortedLoans = [...loans].sort((a, b) => new Date(b.date) - new Date(a.date));

  const renderPayment = (loan, payment) => {
    const isEditing = editing && editing.paymentId === payment._id;
    if (isEditing) {
      return (
        <View key={payment._id} style={{ paddingVertical: 8 }}>
          <View style={common.row}>
            <TextInput
              style={[common.input, { flex: 1 }]}
              keyboardType="numeric"
              value={editing.amount}
              onChangeText={(t) => setEditing((prev) => ({ ...prev, amount: t, error: '' }))}
              placeholderTextColor={colors.muted}
              placeholder="Amount"
            />
            <TextInput
              style={[common.input, { flex: 1 }]}
              value={editing.date}
              onChangeText={(t) => setEditing((prev) => ({ ...prev, date: t, error: '' }))}
              placeholderTextColor={colors.muted}
              placeholder="YYYY-MM-DD"
              maxLength={10}
            />
          </View>
          {editing.error ? <Text style={[common.error, { marginTop: 6 }]}>{editing.error}</Text> : null}
          <View style={[common.row, { marginTop: 8, justifyContent: 'flex-end' }]}>
            <SmallButton title="Save" onPress={() => saveEdit(loan)} />
            <SmallButton title="Cancel" danger onPress={() => setEditing(null)} />
          </View>
        </View>
      );
    }
    return (
      <View key={payment._id} style={[common.listItem, { paddingVertical: 8 }]}>
        <View style={common.listItemLeft}>
          <Text style={common.itemMeta}>{loan.loanType === 'Lent' ? 'Amount received' : 'Amount repaid'}</Text>
          <Text style={common.itemMeta}>{dayOf(payment.date)}</Text>
        </View>
        <Text style={[common.itemAmount, { marginRight: 8 }]}>{formatMoney(payment.amount)}</Text>
        <View style={common.row}>
          <SmallButton title="Edit" onPress={() => startEdit(loan, payment)} />
          <SmallButton title="Delete" danger onPress={() => deletePayment(loan, payment)} />
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={common.container}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={common.title}>Loans</Text>
        <Text style={common.subtitle}>Manage money lent and borrowed</Text>

        <View style={common.summaryRow}>
          <View style={common.summaryCard}>
            <Text style={common.summaryLabel}>Money Lent</Text>
            <Text style={[common.summaryValue, { color: colors.income }]}>{formatMoney(totalLent)}</Text>
            <Text style={common.itemMeta}>To receive</Text>
          </View>
          <View style={common.summaryCard}>
            <Text style={common.summaryLabel}>Money Borrowed</Text>
            <Text style={[common.summaryValue, { color: colors.expense }]}>{formatMoney(totalBorrowed)}</Text>
            <Text style={common.itemMeta}>To repay</Text>
          </View>
        </View>

        {message ? <Text style={common.banner}>{message}</Text> : null}

        <View style={common.card}>
          <Text style={common.sectionHeader}>Add Loan Details</Text>
          <ChipSelect label="Loan Type" options={LOAN_TYPES} value={loanType} onChange={setLoanType} />
          <Field
            label="Person Name"
            placeholder="Enter person name"
            value={personName}
            onChangeText={(t) => { setPersonName(t); setError(''); }}
          />
          <Field
            label="Amount"
            placeholder="Enter amount"
            keyboardType="numeric"
            value={amount}
            onChangeText={(t) => { setAmount(t); setError(''); }}
          />
          <DateField label="Loan Date" value={loanDate} onChangeText={(t) => { setLoanDate(t); setError(''); }} />
          <DateField
            label="Expected Return / Repayment Date (optional)"
            value={dueDate}
            onChangeText={(t) => { setDueDate(t); setError(''); }}
          />
          <Field label="Description" placeholder="Enter description" value={description} onChangeText={setDescription} />
          {error ? <Text style={common.error}>{error}</Text> : null}
          <PrimaryButton title="Add Loan" onPress={addLoan} loading={saving} />
        </View>

        <Text style={[common.sectionHeader, { marginTop: 4 }]}>Loan History</Text>
        {sortedLoans.length === 0 ? (
          <View style={common.card}>
            <Text style={common.emptyText}>No loan records found</Text>
          </View>
        ) : (
          sortedLoans.map((loan) => {
            const remaining = remainingOf(loan);
            const input = repayInputs[loan._id] || { amount: '', date: getTodayDate(), error: '' };
            const history = loan.paymentHistory || [];
            return (
              <View key={loan._id} style={common.card}>
                <View style={[common.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
                  <View style={{ flex: 1 }}>
                    <Text style={common.itemTitle}>{loan.personName}</Text>
                    <Text style={common.itemMeta}>{loan.loanType === 'Lent' ? 'Money Lent' : 'Money Borrowed'}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={common.summaryLabel}>Remaining</Text>
                    <Text style={[common.summaryValue, { fontSize: 20 }]}>{formatMoney(remaining)}</Text>
                  </View>
                </View>

                <Text style={[common.badge, remaining <= 0 ? common.badgeOk : common.badgeWarning]}>
                  {remaining <= 0 ? 'Fully Paid' : 'Pending'}
                </Text>

                <View style={{ marginTop: 10 }}>
                  <Text style={common.itemMeta}>Loan date: {dayOf(loan.date)}</Text>
                  <Text style={common.itemMeta}>Due date: {loan.dueDate ? dayOf(loan.dueDate) : 'Not specified'}</Text>
                  {loan.description ? <Text style={common.itemMeta}>{loan.description}</Text> : null}
                  <Text style={common.itemMeta}>
                    Original {formatMoney(loan.amount)} • {loan.loanType === 'Lent' ? 'Received' : 'Repaid'}{' '}
                    {formatMoney(loan.paidAmount)}
                  </Text>
                </View>

                {remaining > 0 ? (
                  <View style={{ marginTop: 12 }}>
                    <Text style={common.label}>{loan.loanType === 'Lent' ? 'Record amount received' : 'Record repayment'}</Text>
                    <View style={common.row}>
                      <TextInput
                        style={[common.input, { flex: 1 }]}
                        keyboardType="numeric"
                        placeholder="Amount"
                        placeholderTextColor={colors.muted}
                        value={input.amount}
                        onChangeText={(t) => setRepayField(loan._id, 'amount', t)}
                      />
                      <TextInput
                        style={[common.input, { flex: 1 }]}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={colors.muted}
                        maxLength={10}
                        value={input.date}
                        onChangeText={(t) => setRepayField(loan._id, 'date', t)}
                      />
                      <SmallButton title={loan.loanType === 'Lent' ? 'Received' : 'Repay'} onPress={() => addRepayment(loan)} />
                    </View>
                    {input.error ? <Text style={[common.error, { marginTop: 6 }]}>{input.error}</Text> : null}
                  </View>
                ) : null}

                <Text style={[common.label, { marginTop: 14 }]}>Repayment History</Text>
                {history.length === 0 ? (
                  <Text style={common.itemMeta}>No repayment records yet</Text>
                ) : (
                  history.map((payment) => renderPayment(loan, payment))
                )}

                <View style={{ marginTop: 12, alignItems: 'flex-end' }}>
                  <SmallButton title="Delete Loan" danger onPress={() => deleteLoan(loan)} />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
