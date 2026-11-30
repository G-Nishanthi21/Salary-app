import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import api from '../api/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import incomeStyles from '../styles/incomeStyles';

export default function IncomeScreen({ navigation }) {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [incomeDate, setIncomeDate] = useState('');
  const [error, setError] = useState('');
  const [otherIncome, setOtherIncome] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Load income history on mount
  useEffect(() => {
    getOtherIncome();
  }, []);

  const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parts = value.split('-');
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    if (year < 1000 || year > 9999) return false;
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  };

  const getOtherIncome = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await api.get('/api/other-income/all', { headers: { Authorization: `Bearer ${token}` } });
      if (response.data && response.data.otherIncome) {
        setOtherIncome(response.data.otherIncome);
      }
    } catch (e) {
      setMessage('Unable to load other income');
    }
  };

  const addIncome = async () => {
    setError('');
    setMessage('');
    if (!description || !amount || !incomeDate) {
      setError('Please fill all fields');
      return;
    }
    if (Number(amount) <= 0) {
      setError('Amount must be greater than zero');
      return;
    }
    if (!isValidDate(incomeDate)) {
      setError('Please select a valid income date');
      return;
    }
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      const payload = { description, amount: Number(amount), date: incomeDate };
      const response = await api.post('/api/other-income/add', payload, { headers: { Authorization: `Bearer ${token}` } });
      if (response.data && response.data.otherIncome) {
        // Assuming API returns the created object
        setOtherIncome([...otherIncome, response.data.otherIncome]);
        setDescription('');
        setAmount('');
        setIncomeDate('');
        setMessage('Income added successfully');
      } else {
        setMessage(response.data.message || 'Error adding income');
      }
    } catch (e) {
      setMessage('Unable to save income');
    } finally {
      setLoading(false);
    }
  };

  const totalIncome = otherIncome.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <ScrollView contentContainerStyle={incomeStyles.container}>
      <View style={incomeStyles.card}>
        <Text style={incomeStyles.title}>Other Income</Text>
        <Text style={incomeStyles.subtitle}>Manage your additional income</Text>
        <View style={incomeStyles.totalCard}>
          <Text>Total Other Income</Text>
          <Text style={incomeStyles.amount}>₹{totalIncome.toLocaleString('en-IN')}</Text>
        </View>
        <View style={incomeStyles.formCard}>
          <Text style={incomeStyles.sectionHeader}>Add Other Income</Text>
          <View style={incomeStyles.inputGroup}>
            <Text>Income Description</Text>
            <TextInput
              placeholder="Enter income description"
              placeholderTextColor="#795D69"
              value={description}
              onChangeText={(text) => { setDescription(text); setError(''); }}
              style={incomeStyles.input}
            />
          </View>
          <View style={incomeStyles.inputGroup}>
            <Text>Amount</Text>
            <TextInput
              placeholder="Enter amount"
              placeholderTextColor="#795D69"
              keyboardType="numeric"
              value={amount}
              onChangeText={(text) => { setAmount(text); setError(''); }}
              style={incomeStyles.input}
            />
          </View>
          <View style={incomeStyles.inputGroup}>
            <Text>Date</Text>
            <TextInput
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#795D69"
              value={incomeDate}
              onChangeText={(text) => { setIncomeDate(text); setError(''); }}
              style={incomeStyles.input}
            />
          </View>
          {error ? <Text style={incomeStyles.error}>{error}</Text> : null}
          <TouchableOpacity onPress={addIncome} style={incomeStyles.button} disabled={loading}>
            {loading ? <ActivityIndicator color="#F0E1D2" /> : <Text style={incomeStyles.buttonText}>Add Income</Text>}
          </TouchableOpacity>
          {message ? <Text style={incomeStyles.message}>{message}</Text> : null}
        </View>
        <View style={incomeStyles.historySection}>
          <Text style={incomeStyles.sectionHeader}>Income History</Text>
          {otherIncome.length === 0 ? (
            <Text style={incomeStyles.noIncome}>No other income added yet.</Text>
          ) : (
            otherIncome.map((income) => (
              <View key={income._id || income.id} style={incomeStyles.historyItem}>
                <View>
                  <Text style={incomeStyles.historyLabel}>{income.description}</Text>
                  <Text>{income.date.substring(0, 10)}</Text>
                </View>
                <Text style={incomeStyles.historyAmount}>+ ₹{Number(income.amount).toLocaleString('en-IN')}</Text>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
