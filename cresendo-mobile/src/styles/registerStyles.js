import { StyleSheet } from 'react-native';

// Theme colors
const primary = '#4B172D'; // Dark cherry
const background = '#E8D5C3'; // Cream background
const cardBg = '#F0E1D2';
const surface = '#E4CCB8';
const border = '#D5BBA7';

export default StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F0E1D2',
    padding: 20,
  },
  passwordInput: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  container: {
    flexGrow: 1,
    backgroundColor: background,
    padding: 20,
  },
  box: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    elevation: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  inputDisabled: {
    borderWidth: 1,
    borderColor: border,
    borderRadius: 4,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#eee',
    color: '#777',
  },
  button: {
    backgroundColor: primary,
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  fieldError: {
    color: '#e74c3c',
    marginBottom: 8,
  },
  message: {
    marginTop: 12,
    textAlign: 'center',
    fontSize: 14,
  },
  error: {
    color: '#e74c3c',
  },
  success: {
    color: '#28a745',
  },
  loginPrompt: {
    marginTop: 20,
    textAlign: 'center',
    color: '#555',
  },
  loginLink: {
    color: primary,
    fontWeight: '600',
  },
  otpOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  otpPopup: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 20,
    elevation: 4,
  },
  otpClose: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#555',
    marginBottom: 10,
    textAlign: 'center',
  },
  otpEmail: {
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
});