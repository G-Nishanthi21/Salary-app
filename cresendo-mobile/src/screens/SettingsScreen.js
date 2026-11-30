import React, { useState, useEffect } from 'react';
import { View, Text, Switch, TouchableOpacity, ActivityIndicator, ScrollView, Alert, StyleSheet, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import settingsStyles from '../styles/settingsScreenStyles';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import api from '../api/axiosInstance';

export default function SettingsScreen({ navigation }) {
  const [pushEnabled, setPushEnabled] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem('pushEnabled');
        setPushEnabled(stored === 'true');
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const registerForPush = async () => {
    // Expo Go on Android can't receive push notifications (removed in SDK 53).
    if (Platform.OS === 'android' && Constants.executionEnvironment === 'storeClient') {
      Alert.alert('Not available in Expo Go', 'Push notifications work in the installed app (APK), not in Expo Go.');
      return;
    }
    if (!Device.isDevice) {
      Alert.alert('Error', 'Must use physical device for Push Notifications');
      return;
    }
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      Alert.alert('Error', 'Failed to get push token permission!');
      return;
    }
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    // No backend endpoint for push registration; store token locally.
    // Token is saved in AsyncStorage below.
    await AsyncStorage.setItem('expoPushToken', token);
    Alert.alert('Success', 'Push token registered');
  };

  const togglePush = async (value) => {
    setPushEnabled(value);
    await AsyncStorage.setItem('pushEnabled', value.toString());
    if (value) {
      await registerForPush();
    }
  };

  if (loading) {
    return (
      <View style={settingsStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4B172D" />
        <Text style={settingsStyles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={settingsStyles.container}>
      <View style={settingsStyles.box}>
        <Text style={settingsStyles.title}>App Settings</Text>
        <View style={settingsStyles.row}>
          <Text style={settingsStyles.label}>Enable Push Notifications</Text>
          <Switch value={pushEnabled} onValueChange={togglePush} />
        </View>
        {/* Additional local settings can be added here */}
      </View>
    </ScrollView>
  );
}
