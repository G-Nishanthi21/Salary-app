import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0E1D2',
    padding: 20,
  },
  box: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#4B172D',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#795D69',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
    color: '#333',
  },
  button: {
    backgroundColor: '#4B172D',
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#F0E1D2',
    fontSize: 16,
    fontWeight: '500',
  },
  error: {
    color: '#D9534F',
    marginTop: 8,
    textAlign: 'center',
  },
  success: {
    color: '#5CB85C',
    marginTop: 8,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0E1D2',
  },
  loadingText: {
    marginTop: 10,
    color: '#4B172D',
  },
  separator: {
    height: 1,
    backgroundColor: '#D5BBA7',
    marginVertical: 20,
  },
  subTitle: {
    fontSize: 20,
    fontWeight: '500',
    color: '#4B172D',
    marginBottom: 10,
    textAlign: 'center',
  },
  inputDisabled: {
    borderWidth: 1,
    borderColor: '#AAA',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
    backgroundColor: '#EEE',
    color: '#555',
  },
});