// Shared date and money helpers for the mobile screens.

export const formatMoney = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

// Formats a Date as YYYY-MM-DD using the local calendar day.
export const toDateString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getTodayDate = () => toDateString(new Date());

// Returns the YYYY-MM-DD part of an ISO string or Date coming from the API.
export const dayOf = (value) => (value ? String(value).substring(0, 10) : '');

export const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000 || year > 9999) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

// Next due date for a Weekly or Monthly schedule. Monthly keeps the same day
// number, clamped to the last day of shorter months (e.g. 31 Jan -> 28 Feb).
export const getNextDate = (dateStr, frequency) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (frequency === 'Weekly') {
    return toDateString(new Date(year, month - 1, day + 7));
  }
  const lastDay = new Date(year, month + 1, 0).getDate();
  return toDateString(new Date(year, month, Math.min(day, lastDay)));
};

// Pulls the server's message out of an axios error, with a fallback.
export const apiError = (error, fallback) =>
  (error && error.response && error.response.data && error.response.data.message) || fallback;
