import React, { useState, useContext } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { Eye, EyeOff, X } from 'lucide-react-native'; // Assuming lucide-react-native exists or use vector icons placeholder
import { AuthContext } from '../navigation/AppNavigator';
import api from '../api/axiosInstance';
import AsyncStorage from '@react-native-async-storage/async-storage';
import registerStyles from '../styles/registerStyles';

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [otpMessageType, setOtpMessageType] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const authContext = useContext(AuthContext);

  const handlePhone = (value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    if (cleaned.length <= 10) setPhone(cleaned);
  };

  const formatDateInput = (value) => {
    const digits = value.replace(/[^0-9]/g, '');
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.substring(0,2)}-${digits.substring(2,4)}-${digits.substring(4,8)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.substring(0,2)}-${digits.substring(2)}`;
    }
    setDateOfBirth(formatted);
  };

  const handleRegister = async () => {
    setErrors({});
    setMessage('');
    setMessageType('');
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    if (!phone) newErrors.phone = 'Phone number is required';
    else if (phone.length !== 10) newErrors.phone = 'Phone number must contain 10 digits';
    if (!dateOfBirth) newErrors.dateOfBirth = 'Date of birth is required';
    else if (dateOfBirth.length !== 10) newErrors.dateOfBirth = 'Enter date in DD-MM-YYYY format';
    else {
      const [dayStr, monthStr, yearStr] = dateOfBirth.split('-');
      const day = Number(dayStr);
      const month = Number(monthStr);
      const year = Number(yearStr);
      const checkDate = new Date(year, month - 1, day);
      if (
        day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > new Date().getFullYear() ||
        checkDate.getDate() !== day || checkDate.getMonth() !== month - 1 || checkDate.getFullYear() !== year
      ) {
        newErrors.dateOfBirth = 'Please enter a valid date of birth';
      }
    }
    if (!password) newErrors.password = 'Password is required';
    if (!confirmPassword) newErrors.confirmPassword = 'Confirm password is required';
    else if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setOtpLoading(true);
      const response = await api.post('/api/user/register/send-otp', { email });
      const data = response.data;
      if (response.status === 200) {
        setShowOTP(true);
        setOtp('');
        setOtpMessage('OTP sent successfully. Please check your email.');
        setOtpMessageType('success');
      } else {
        setMessage(data.message);
        setMessageType('error');
      }
    } catch (err) {
      setMessage('Server connection failed');
      setMessageType('error');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    setOtpMessage('');
    setOtpMessageType('');
    if (!otp) { setOtpMessage('OTP is required'); setOtpMessageType('error'); return; }
    if (otp.length !== 6) { setOtpMessage('Enter 6 digit OTP'); setOtpMessageType('error'); return; }
    try {
      setOtpLoading(true);
      const [dd, mm, yy] = dateOfBirth.split('-');
      const formattedDate = `${yy}-${mm}-${dd}`;
      const response = await api.post('/api/user/register/verify-otp', {
        name,
        email,
        phone,
        dateOfBirth: formattedDate,
        password,
        confirmPassword,
        otp,
      });
      const data = response.data;
      if (response.status === 201) {
        setShowOTP(false);
        setMessage('Registration successful! You can login now.');
        setMessageType('success');
        // reset fields
        setName(''); setEmail(''); setPhone(''); setDateOfBirth(''); setPassword(''); setConfirmPassword(''); setOtp('');
      } else {
        setOtpMessage(data.message);
        setOtpMessageType('error');
      }
    } catch (err) {
      setOtpMessage('Server connection failed');
      setOtpMessageType('error');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={registerStyles.container}>
      <View style={registerStyles.box}>
        <Text style={registerStyles.title}>Create Account</Text>
        <View style={{ width: '100%' }}>
          {/* Name */}
          <TextInput placeholder="Full Name" placeholderTextColor="#795D69" value={name} onChangeText={setName} style={registerStyles.input} />
          {errors.name && <Text style={registerStyles.fieldError}>{errors.name}</Text>}
          {/* Email */}
          <TextInput placeholder="Email Address" placeholderTextColor="#795D69" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" style={registerStyles.input} />
          {errors.email && <Text style={registerStyles.fieldError}>{errors.email}</Text>}
          {/* Phone */}
          <TextInput placeholder="Phone Number" placeholderTextColor="#795D69" value={phone} onChangeText={handlePhone} keyboardType="numeric" maxLength={10} style={registerStyles.input} />
          {errors.phone && <Text style={registerStyles.fieldError}>{errors.phone}</Text>}
          {/* DOB */}
          <TextInput placeholder="DD-MM-YYYY" placeholderTextColor="#795D69" value={dateOfBirth} onChangeText={formatDateInput} maxLength={10} keyboardType="numeric" style={registerStyles.input} />
          {errors.dateOfBirth && <Text style={registerStyles.fieldError}>{errors.dateOfBirth}</Text>}
          {/* Password */}
          <View style={registerStyles.passwordInput}>
            <TextInput placeholder="Password" placeholderTextColor="#795D69" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} style={registerStyles.input} />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? <Eye size={19} /> : <EyeOff size={19} />}
            </TouchableOpacity>
          </View>
          {errors.password && <Text style={registerStyles.fieldError}>{errors.password}</Text>}
          {/* Confirm Password */}
          <View style={registerStyles.passwordInput}>
            <TextInput placeholder="Confirm Password" placeholderTextColor="#795D69" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showConfirmPassword} style={registerStyles.input} />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
              {showConfirmPassword ? <Eye size={19} /> : <EyeOff size={19} />}
            </TouchableOpacity>
          </View>
          {errors.confirmPassword && <Text style={registerStyles.fieldError}>{errors.confirmPassword}</Text>}

          <TouchableOpacity onPress={handleRegister} style={registerStyles.button} disabled={otpLoading}>
            {otpLoading ? <ActivityIndicator color="#F0E1D2" /> : <Text style={registerStyles.buttonText}>Register</Text>}
          </TouchableOpacity>

          {message ? (<Text style={[registerStyles.message, messageType === 'error' ? registerStyles.error : registerStyles.success]}>{message}</Text>) : null}
        </View>
        <Text style={registerStyles.loginPrompt}>Already have an account? <Text style={registerStyles.loginLink} onPress={() => navigation.navigate('Login')}>Login</Text></Text>
      </View>

      {/* OTP Overlay */}
      {showOTP && (
        <View style={registerStyles.otpOverlay}>
          <View style={registerStyles.otpPopup}>
            <TouchableOpacity style={registerStyles.otpClose} onPress={() => setShowOTP(false)}>
              <X size={20} />
            </TouchableOpacity>
            <Text style={registerStyles.title}>Email Verification</Text>
            <Text style={registerStyles.subtitle}>We have sent a 6-digit OTP to</Text>
            <Text style={registerStyles.otpEmail}>{email}</Text>
            <TextInput placeholder="Enter OTP" placeholderTextColor="#795D69" value={otp} onChangeText={(val) => {
              const cleaned = val.replace(/[^0-9]/g, '');
              if (cleaned.length <= 6) setOtp(cleaned);
            }} keyboardType="numeric" maxLength={6} style={registerStyles.input} />
            {otpMessage && <Text style={[registerStyles.message, otpMessageType === 'error' ? registerStyles.error : registerStyles.success]}>{otpMessage}</Text>}
            <TouchableOpacity onPress={handleVerifyOTP} style={registerStyles.button} disabled={otpLoading}>
              {otpLoading ? <ActivityIndicator color="#F0E1D2" /> : <Text style={registerStyles.buttonText}>Verify OTP</Text>}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
