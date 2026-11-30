import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import api from '../api/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import salaryStyles from '../styles/salaryStyles';

export default function SalaryScreen({ navigation }) {
  const [salary, setSalary] = useState('');
  const [salaryDate, setSalaryDate] = useState('');
  const [salaryHistory, setSalaryHistory] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Load salary history on mount
  useEffect(() => {
    getSalaryHistory();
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

  const getSalaryHistory = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await api.get('/api/salary/all', { headers: { Authorization: `Bearer ${token}` } });
      if (response.data && response.data.salaries) {
        setSalaryHistory(response.data.salaries);
      }
    } catch (e) {
      setMessage('Unable to load salary history');
    }
  };

  const handleSubmit = async () => {
    setMessage('');
    if (salary === '' || salaryDate === '') {
      setMessage('Please enter salary amount and date');
      return;
    }
    if (Number(salary) <= 0) {
      setMessage('Please enter a valid salary amount');
      return;
    }
    if (!isValidDate(salaryDate)) {
      setMessage('Please select a valid salary date');
      return;
    }
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem('userToken');
      const salaryData = { amount: Number(salary), date: salaryDate, description: 'Monthly Salary' };
      const response = await api.post('/api/salary/add', salaryData, { headers: { Authorization: `Bearer ${token}` } });
      if (response.data && response.data.salary) {
        setSalaryHistory([...salaryHistory, response.data.salary]);
        setSalary('');
        setSalaryDate('');
        setMessage('Salary added successfully');
      } else {
        setMessage(response.data.message || 'Error adding salary');
      }
    } catch (e) {
      setMessage('Unable to save salary');
    } finally {
      setLoading(false);
    }
  };

  // Calculate total salary
  const totalSalary = salaryHistory.reduce((sum, item) => sum + Number(item.amount), 0);

  return (
    <ScrollView contentContainerStyle={salaryStyles.container}>
      <View style={salaryStyles.card}>
        <Text style={salaryStyles.title}>My Salary</Text>
        <Text style={salaryStyles.subtitle}>Manage your monthly salary</Text>
        <View style={salaryStyles.totalCard}>
          <Text>Total Salary Received</Text>
          <Text style={salaryStyles.amount}>₹{totalSalary.toLocaleString('en-IN')}</Text>
          <Text>Your total salary records</Text>
        </View>
        <View style={salaryStyles.formCard}>
          <Text style={salaryStyles.sectionHeader}>Add Salary</Text>
          <View style={salaryStyles.inputGroup}>
            <Text>Salary Amount</Text>
            <TextInput
              placeholder="Enter salary amount"
              placeholderTextColor="#795D69"
              value={salary}
              keyboardType="numeric"
              onChangeText={(text) => { setSalary(text); setMessage(''); }}
              style={salaryStyles.input}
            />
          </View>
          <View style={salaryStyles.inputGroup}>
            <Text>Salary Received Date</Text>
            <TextInput
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#795D69"
              value={salaryDate}
              onChangeText={(text) => { setSalaryDate(text); setMessage(''); }}
              style={salaryStyles.input}
            />
          </View>
          <TouchableOpacity onPress={handleSubmit} style={salaryStyles.button} disabled={loading}>
            {loading ? <ActivityIndicator color="#F0E1D2" /> : <Text style={salaryStyles.buttonText}>Save Salary</Text>}
          </TouchableOpacity>
          {message ? <Text style={salaryStyles.message}>{message}</Text> : null}
        </View>
        <View style={salaryStyles.historySection}>
          <Text style={salaryStyles.sectionHeader}>Salary History</Text>
          {salaryHistory.length === 0 ? (
            <Text style={salaryStyles.noSalary}>No salary records added yet</Text>
          ) : (
            salaryHistory.map(item => (
              <View key={item._id} style={salaryStyles.historyItem}>
                <View>
                  <Text style={salaryStyles.historyLabel}>Monthly Salary</Text>
                  <Text>{item.date.substring(0,10)}</Text>
                </View>
                <Text style={salaryStyles.historyAmount}>+ ₹{Number(item.amount).toLocaleString('en-IN')}</Text>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
