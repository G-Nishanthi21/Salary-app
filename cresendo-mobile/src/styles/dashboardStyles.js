import { StyleSheet } from 'react-native';

// Theme colors
const primary = '#4B172D'; // Dark cherry
const background = '#E8D5C3'; // Main background (cream)
const cardBg = '#F0E1D2';
const surface = '#E4CCB8';
const border = '#D5BBA7';

export default StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: background,
    padding: 16,
  },
  welcomeBox: {
    backgroundColor: cardBg,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    elevation: 2,
  },
  smallTitle: {
    fontSize: 14,
    color: primary,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: primary,
    marginBottom: 8,
  },
  dateBox: {
    backgroundColor: surface,
    padding: 8,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  balanceCard: {
    backgroundColor: cardBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    elevation: 2,
  },
  balanceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  balanceStatus: {
    color: primary,
    fontWeight: '500',
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: primary,
    marginBottom: 4,
  },
  balanceBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  card: {
    backgroundColor: cardBg,
    borderRadius: 6,
    padding: 8,
    marginBottom: 8,
    elevation: 1,
  },
  cardIcon: {
    fontSize: 20,
    color: primary,
    marginBottom: 4,
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '600',
    color: primary,
    marginBottom: 4,
  },
  lentCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#6c757d',
  },
  borrowedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#28a745',
  },
  budgetSection: {
    backgroundColor: cardBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  budgetTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: primary,
  },
  budgetInputArea: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  budgetInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: border,
    borderRadius: 4,
    padding: 8,
    marginRight: 8,
    backgroundColor: '#fff',
  },
  budgetButton: {
    backgroundColor: primary,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  budgetError: {
    color: '#e74c3c',
    marginTop: 4,
  },
  budgetEmpty: {
    alignItems: 'center',
    padding: 12,
  },
  budgetDetails: {
    marginTop: 8,
  },
  budgetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#ddd',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: 8,
    backgroundColor: primary,
  },
  progressOver: {
    backgroundColor: '#e74c3c',
  },
  budgetRemaining: {
    marginTop: 4,
  },
  budgetWarning: {
    marginTop: 4,
    backgroundColor: '#f8d7da',
    padding: 6,
    borderRadius: 4,
  },
  recentExpenses: {
    backgroundColor: cardBg,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: primary,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  expenseIcon: {
    fontSize: 16,
  },
  expenseDetails: {
    flex: 1,
    marginLeft: 8,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#e74c3c',
  },
  emptyExpenses: {
    alignItems: 'center',
    padding: 12,
  },
  logoutButton: {
    backgroundColor: primary,
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 20,
  },
  logoutText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});