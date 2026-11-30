import { StyleSheet } from 'react-native';

export default StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F0E1D2',
    padding: 20,
  },
  box: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 15,
    elevation: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: '#4B172D',
    marginBottom: 12,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0E1D2',
  },
  loadingText: {
    marginTop: 8,
    color: '#4B172D',
  },
  notificationItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#DDD',
  },
  notificationText: {
    fontSize: 15,
    color: '#333',
    marginBottom: 4,
  },
  unreadBadge: {
    backgroundColor: '#D9534F',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  unreadText: {
    color: '#FFF',
    fontSize: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  actionBtn: {
    padding: 6,
    backgroundColor: '#4B172D',
    borderRadius: 4,
  },
  actionText: {
    color: '#F0E1D2',
    fontSize: 13,
  },
  error: {
    color: '#D9534F',
    marginVertical: 8,
    textAlign: 'center',
  },
  empty: {
    color: '#795D69',
    textAlign: 'center',
    marginTop: 20,
  },
});
