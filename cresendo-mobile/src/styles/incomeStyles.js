import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#E8D5C3',
    padding: 20,
  },
  card: {
    backgroundColor: '#F0E1D2',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#4B172D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#4B172D',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#795D69',
    marginBottom: 15,
    textAlign: 'center',
  },
  totalCard: {
    backgroundColor: '#D5BBA7',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  amount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4B172D',
    marginTop: 5,
  },
  formCard: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4B172D',
    marginBottom: 10,
  },
  inputGroup: {
    marginBottom: 12,
  },
  input: {
    width: '100%',
    padding: 10,
    borderWidth: 1,
    borderColor: '#D5BBA7',
    borderRadius: 6,
    backgroundColor: '#E8D5C3',
    color: '#4B172D',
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
    color: '#B53D3D',
    marginTop: 8,
  },
  message: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
  },
  historySection: {
    marginTop: 10,
  },
  noIncome: {
    textAlign: 'center',
    color: '#795D69',
    fontStyle: 'italic',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#D5BBA7',
  },
  historyLabel: {
    fontSize: 14,
    color: '#4B172D',
  },
  historyAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4B172D',
  },
});