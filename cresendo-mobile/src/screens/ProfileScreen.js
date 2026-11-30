// ProfileScreen.js – displays and edits user profile, allows password change
import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView, Alert, StyleSheet } from 'react-native';
import api from '../api/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import profileStyles from '../styles/profileScreenStyles';

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', dateOfBirth: '' });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');

  // password change fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await api.get('/api/user/profile');
        if (res.data && res.data.user) {
          const { name, email, phone, dateOfBirth } = res.data.user;
          setProfile({ name: name || '', email: email || '', phone: phone || '', dateOfBirth: dateOfBirth ? new Date(dateOfBirth).toISOString().substring(0, 10) : '' });
        }
      } catch (e) {
        setMessage('Failed to load profile');
        setMessageType('error');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleUpdate = async () => {
    setMessage('');
    setMessageType('');
    try {
      const payload = {
        name: profile.name,
        phone: profile.phone,
        dateOfBirth: profile.dateOfBirth,
      };
      const res = await api.put('/api/user/profile/update', payload);
      if (res.status === 200) {
        setMessage('Profile updated');
        setMessageType('success');
      } else {
        setMessage(res.data.message || 'Update failed');
        setMessageType('error');
      }
    } catch (e) {
      setMessage('Error updating profile');
      setMessageType('error');
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'All password fields are required');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }
    setPwdLoading(true);
    try {
      const payload = { currentPassword, newPassword, confirmPassword };
      const res = await api.put('/api/user/change-password', payload);
      if (res.status === 200) {
        Alert.alert('Success', 'Password changed');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', res.data.message || 'Password change failed');
      }
    } catch (e) {
      Alert.alert('Error', 'Unable to change password');
    } finally {
      setPwdLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={profileStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4B172D" />
        <Text style={profileStyles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={profileStyles.container}>
      <View style={profileStyles.box}>
        <Text style={profileStyles.title}>My Profile</Text>
        <TextInput placeholder="Name" placeholderTextColor="#795D69" value={profile.name} onChangeText={t => setProfile({ ...profile, name: t })} style={profileStyles.input} />
        <TextInput placeholder="Email (read‑only)" placeholderTextColor="#795D69" value={profile.email} editable={false} style={profileStyles.inputDisabled} />
        <TextInput placeholder="Phone" placeholderTextColor="#795D69" value={profile.phone} onChangeText={t => setProfile({ ...profile, phone: t })} keyboardType="numeric" style={profileStyles.input} />
        <TextInput placeholder="Date of Birth (YYYY-MM-DD)" placeholderTextColor="#795D69" value={profile.dateOfBirth} onChangeText={t => setProfile({ ...profile, dateOfBirth: t })} style={profileStyles.input} />
        <TouchableOpacity onPress={handleUpdate} style={profileStyles.button}>
          <Text style={profileStyles.buttonText}>Update Profile</Text>
        </TouchableOpacity>
        {message ? <Text style={messageType === 'error' ? profileStyles.error : profileStyles.success}>{message}</Text> : null}
        <View style={profileStyles.separator} />
        <Text style={profileStyles.subTitle}>Change Password</Text>
        <TextInput placeholder="Current Password" placeholderTextColor="#795D69" secureTextEntry value={currentPassword} onChangeText={setCurrentPassword} style={profileStyles.input} />
        <TextInput placeholder="New Password" placeholderTextColor="#795D69" secureTextEntry value={newPassword} onChangeText={setNewPassword} style={profileStyles.input} />
        <TextInput placeholder="Confirm New Password" placeholderTextColor="#795D69" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} style={profileStyles.input} />
        <TouchableOpacity onPress={handlePasswordChange} style={profileStyles.button} disabled={pwdLoading}>
          {pwdLoading ? <ActivityIndicator color="#F0E1D2" /> : <Text style={profileStyles.buttonText}>Change Password</Text>}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
