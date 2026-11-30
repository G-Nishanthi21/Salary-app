import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    minHeight: '100%', // use flex
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8D5C3', // dark cream? original light brown - keep
    padding: 30,
  },
  box: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#F0E1D2',
    padding: 35,
    borderWidth: 1,
    borderColor: '#D5BBA7',
    borderRadius: 12,
    shadowColor: '#4B172D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
  },
  title: {
    textAlign: 'center',
    color: '#4B172D',
    marginBottom: 10,
    fontSize: 24,
    fontWeight: '600',
  },
  subtitle: {
    textAlign: 'center',
    color: '#795D69',
    marginBottom: 20,
    fontSize: 14,
  },
  input: {
    width: '100%',
    padding: 12,
    borderWidth: 1,
    borderColor: '#D5BBA7',
    borderRadius: 6,
    backgroundColor: '#E8D5C3',
    color: '#4B172D',
    marginBottom: 10,
  },
  button: {
    padding: 12,
    backgroundColor: '#4B172D',
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#F0E1D2',
    fontSize: 16,
    fontWeight: '500',
  },
  message: {
    marginTop: 15,
    padding: 12,
    borderRadius: 8,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  error: {
    color: '#B53D3D',
    backgroundColor: '#E8C9BE',
    borderColor: '#D5A99C',
    borderWidth: 1,
  },
  success: {
    color: '#28613B',
    backgroundColor: '#D5E5D5',
    borderColor: '#B5CEB5',
    borderWidth: 1,
  },
});