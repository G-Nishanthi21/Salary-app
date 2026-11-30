import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import api from '../api/axiosInstance';
import notificationsStyles from '../styles/notificationsScreenStyles';

export default function NotificationsScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    try {
      const res = await api.get('/api/notification/all');
      if (res.data && Array.isArray(res.data.notifications)) {
        setNotifications(res.data.notifications);
      } else {
        setNotifications([]);
      }
    } catch (e) {
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadNotifications();
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.put(`/api/notification/read/${id}`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (e) {
      Alert.alert('Error', 'Unable to mark notification as read');
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/api/notification/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (e) {
      Alert.alert('Error', 'Unable to mark all as read');
    }
  };

  const deleteNotification = async (id) => {
    try {
      await api.delete(`/api/notification/delete/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (e) {
      Alert.alert('Error', 'Unable to delete notification');
    }
  };

  const renderItem = ({ item }) => {
    const dateStr = item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN') : '';
    return (
      <View style={notificationsStyles.notificationItem}>
        <Text style={notificationsStyles.notificationText}>[{dateStr}] {item.title || 'Notification'}</Text>
        <Text style={notificationsStyles.notificationText}>{item.message || ''}</Text>
        {!item.isRead && (
          <View style={notificationsStyles.unreadBadge}>
            <Text style={notificationsStyles.unreadText}>UNREAD</Text>
          </View>
        )}
        <View style={notificationsStyles.actionsRow}>
          {!item.isRead && (
            <TouchableOpacity style={notificationsStyles.actionBtn} onPress={() => markAsRead(item._id)}>
              <Text style={notificationsStyles.actionText}>Mark Read</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={notificationsStyles.actionBtn} onPress={() => deleteNotification(item._id)}>
            <Text style={notificationsStyles.actionText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={notificationsStyles.loadingContainer}>
        <ActivityIndicator size="large" color="#4B172D" />
        <Text style={notificationsStyles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <View style={notificationsStyles.container}>
      <View style={notificationsStyles.box}>
        <Text style={notificationsStyles.title}>Notifications</Text>
        <TouchableOpacity style={notificationsStyles.actionBtn} onPress={markAllAsRead}>
          <Text style={notificationsStyles.actionText}>Mark All Read</Text>
        </TouchableOpacity>
        {error ? <Text style={notificationsStyles.error}>{error}</Text> : null}
        {notifications.length === 0 ? (
          <Text style={notificationsStyles.empty}>No notifications.</Text>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item._id?.toString() || Math.random().toString()}
            renderItem={renderItem}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          />
        )}
      </View>
    </View>
  );
}
