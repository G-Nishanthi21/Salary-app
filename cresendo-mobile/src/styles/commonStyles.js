import { StyleSheet } from 'react-native';

// Palette shared with the existing Income / Salary screens.
export const colors = {
  background: '#E8D5C3',
  card: '#F0E1D2',
  accent: '#D5BBA7',
  primary: '#4B172D',
  muted: '#795D69',
  error: '#B53D3D',
  income: '#2E7D4F',
  expense: '#B53D3D',
  loan: '#8A5A00',
  white: '#FFFFFF',
};

export default StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: colors.background,
    padding: 16,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 2,
    marginBottom: 16,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  sectionHeader: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 12,
  },
  sectionHint: {
    fontSize: 13,
    color: colors.muted,
    marginTop: -8,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 12,
    padding: 14,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.primary,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.primary,
    marginBottom: 6,
  },
  inputGroup: {
    marginBottom: 12,
  },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 8,
    backgroundColor: colors.background,
    color: colors.primary,
    fontSize: 15,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.background,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.primary,
    fontSize: 13,
  },
  chipTextSelected: {
    color: colors.card,
    fontWeight: '600',
  },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: colors.card,
    fontSize: 16,
    fontWeight: '600',
  },
  smallButton: {
    backgroundColor: colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  smallButtonText: {
    color: colors.card,
    fontSize: 13,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.error,
  },
  dangerButtonText: {
    color: colors.error,
  },
  error: {
    color: colors.error,
    marginBottom: 8,
    fontSize: 13,
  },
  banner: {
    color: colors.error,
    backgroundColor: colors.card,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    color: colors.muted,
    fontStyle: 'italic',
    paddingVertical: 12,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.accent,
  },
  listItemLeft: {
    flex: 1,
    paddingRight: 12,
  },
  listItemRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary,
  },
  itemMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  itemAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
    fontSize: 11,
    fontWeight: '600',
  },
  badgeWarning: {
    backgroundColor: '#F6D7D7',
    color: colors.error,
  },
  badgeOk: {
    backgroundColor: '#D8EEDF',
    color: colors.income,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
});
