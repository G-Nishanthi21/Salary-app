
import { StyleSheet } from 'react-native';

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 35,
    backgroundColor: '#E8D5C3'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8D5C3'
  },
  loadingText: {
    marginTop: 12,
    color: '#4B172D'
  },
  header: {
    marginBottom: 18
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4B172D'
  },
  subtitle: {
    color: '#795D69',
    marginTop: 5
  },
  filterCard: {
    backgroundColor: '#F0E1D2',
    padding: 16,
    borderRadius: 14,
    marginBottom: 16
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4B172D',
    marginBottom: 13
  },
  periodRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18
  },
  periodButton: {
    flex: 1,
    padding: 11,
    backgroundColor: '#E4CCB8',
    borderRadius: 9,
    alignItems: 'center'
  },
  activePeriodButton: {
    backgroundColor: '#4B172D'
  },
  periodText: {
    color: '#4B172D',
    fontWeight: '600'
  },
  activePeriodText: {
    color: '#F0E1D2'
  },
  inputLabel: {
    color: '#4B172D',
    fontWeight: '600',
    marginBottom: 7
  },
  dateInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5BBA7',
    padding: 12,
    borderRadius: 9,
    color: '#4B172D'
  },
  refreshButton: {
    marginTop: 12,
    backgroundColor: '#4B172D',
    padding: 12,
    borderRadius: 9,
    alignItems: 'center'
  },
  refreshButtonText: {
    color: '#F0E1D2',
    fontWeight: 'bold'
  },
  balanceCard: {
    backgroundColor: '#4B172D',
    borderRadius: 15,
    padding: 20,
    marginBottom: 16
  },
  balanceLabel: {
    color: '#F0E1D2',
    fontSize: 14
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: 'bold',
    marginTop: 12
  },
  balanceNote: {
    color: '#E4CCB8',
    marginTop: 8
  },
  summaryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  summaryCard: {
    width: '48%',
    backgroundColor: '#F0E1D2',
    borderRadius: 12,
    padding: 13,
    marginBottom: 12,
    borderLeftWidth: 4
  },
  incomeCard: {
    borderLeftColor: '#347A58'
  },
  expenseCard: {
    borderLeftColor: '#B53D3D'
  },
  lentCard: {
    borderLeftColor: '#C17A35'
  },
  borrowedCard: {
    borderLeftColor: '#5277A5'
  },
  cardLabel: {
    color: '#795D69',
    fontSize: 12
  },
  cardAmount: {
    color: '#4B172D',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 7
  },
  cardNote: {
    color: '#795D69',
    fontSize: 10,
    marginTop: 5
  },
  detailCard: {
    backgroundColor: '#F0E1D2',
    padding: 16,
    borderRadius: 13,
    marginBottom: 15
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#D5BBA7'
  },
  detailLabel: {
    color: '#704A5C',
    flex: 1,
    paddingRight: 8
  },
  detailAmount: {
    color: '#4B172D',
    fontWeight: '600'
  },
  negativeAmount: {
    color: '#B53D3D',
    fontWeight: 'bold'
  },
  positiveAmount: {
    color: '#347A58',
    fontWeight: 'bold'
  },
  finalAmount: {
    color: '#4B172D',
    fontWeight: 'bold',
    fontSize: 16
  },
  transactionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#D5BBA7',
    paddingVertical: 12
  },
  transactionInfo: {
    flex: 1,
    paddingRight: 10
  },
  transactionType: {
    color: '#4B172D',
    fontWeight: 'bold'
  },
  transactionDescription: {
    color: '#795D69',
    marginTop: 4
  },
  transactionDate: {
    color: '#795D69',
    fontSize: 11,
    marginTop: 4
  },
  transactionAmount: {
    color: '#4B172D',
    fontWeight: 'bold'
  },
  emptyText: {
    color: '#795D69',
    textAlign: 'center',
    padding: 15
  },
  downloadCard: {
    backgroundColor: '#F0E1D2',
    padding: 16,
    borderRadius: 13
  },
  downloadSubtitle: {
    color: '#795D69',
    marginBottom: 15
  },
  pdfButton: {
    backgroundColor: '#4B172D',
    borderRadius: 9,
    padding: 14,
    alignItems: 'center',
    marginBottom: 10
  },
  excelButton: {
    backgroundColor: '#347A58',
    borderRadius: 9,
    padding: 14,
    alignItems: 'center'
  },
  downloadButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold'
  },
  error: {
    color: '#B53D3D',
    marginTop: 10
  },
  message: {
    color: '#347A58',
    marginTop: 10,
    textAlign: 'center'
  }
});

export default styles;
