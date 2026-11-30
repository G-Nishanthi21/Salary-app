
import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AuthContext } from '../navigation/AppNavigator';
import api from '../api/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import loginStyles from '../styles/loginStyles';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);

  const authContext = useContext(AuthContext);

  const handleLogin = async () => {
    setMessage('');
    setMessageType('');
    setLoading(true);

    try {
      const response = await api.post('/api/user/login', {
        email: email,
        password: password
      });

      const data = response.data;

      if (response.status === 200) {
        await AsyncStorage.setItem('userToken', data.token);
        await AsyncStorage.setItem('userDetails', JSON.stringify(data.user));

        // Setting the token switches the navigator to the logged-in screens.
        authContext.signIn(data.token);

      } else {
        setMessage(data.message || 'Login failed');
        setMessageType('error');
      }

    } catch (error) {

      if (error.response) {
        setMessage(
          'Server Error: ' +
          error.response.status +
          ' - ' +
          JSON.stringify(error.response.data)
        );

      } else if (error.request) {
        setMessage('Network Error: ' + error.message);

      } else {
        setMessage('Error: ' + error.message);
      }

      setMessageType('error');

    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={loginStyles.container}>
      <View style={loginStyles.box}>
        <Text style={loginStyles.title}>Welcome to Cresendo</Text>

        <Text style={loginStyles.subtitle}>
          Login to manage your money
        </Text>

        <View style={{ width: '100%' }}>

          <TextInput
            placeholder="Email Address"
            placeholderTextColor="#795D69"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={loginStyles.input}
          />

          <TextInput
            placeholder="Password"
            placeholderTextColor="#795D69"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            style={loginStyles.input}
          />

          <TouchableOpacity
            onPress={handleLogin}
            style={loginStyles.button}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#F0E1D2" />
            ) : (
              <Text style={loginStyles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>

          <Text style={{ marginTop: 15, textAlign: 'center', color: '#795D69' }}>
            Don't have an account?{' '}
            <Text
              style={{ color: '#4B172D', fontWeight: '600' }}
              onPress={() => navigation.navigate('Register')}
            >
              Register
            </Text>
          </Text>

          {message ? (
            <Text
              style={[
                loginStyles.message,
                messageType === 'error'
                  ? loginStyles.error
                  : loginStyles.success
              ]}
            >
              {message}
            </Text>
          ) : null}

        </View>
      </View>
    </View>
  );
}
