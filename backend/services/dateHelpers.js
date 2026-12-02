// Date helpers that always work in the Asia/Kolkata timezone.
// Dates sent from the app as "YYYY-MM-DD" are stored as UTC midnight,
// which is 05:30 AM on the same day in Kolkata, so the calendar day never shifts.

const TIMEZONE = "Asia/Kolkata";

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// Returns "YYYY-MM-DD" for a date in Asia/Kolkata timezone
function getKolkataDateString(dateInput) {

    if (dateInput === undefined || dateInput === null || dateInput === "") {
        return null;
    }

    const date = dateInput instanceof Date ? dateInput : new Date(dateInput);

    if (isNaN(date.getTime())) {
        return null;
    }

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: TIMEZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);
}

// Returns "YYYY-MM" for a date in Asia/Kolkata timezone
function getKolkataMonth(dateInput) {

    const dateString = getKolkataDateString(dateInput);

    if (!dateString) {
        return null;
    }

    return dateString.substring(0, 7);
}

function getTodayString() {
    return getKolkataDateString(new Date());
}

function getCurrentMonth() {
    return getKolkataMonth(new Date());
}

// Checks "YYYY-MM-DD" format and that the day really exists
function isValidDateString(value) {

    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parts = value.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    if (year < 1900 || year > 9999) {
        return false;
    }

    const date = new Date(Date.UTC(year, month - 1, day));

    if (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    ) {
        return true;
    }

    return false;
}

function isValidMonthString(value) {

    if (typeof value !== "string" || !/^\d{4}-\d{2}$/.test(value)) {
        return false;
    }

    const month = Number(value.substring(5, 7));

    if (month < 1 || month > 12) {
        return false;
    }

    return true;
}

// Accepts "YYYY-MM-DD" or a full ISO date and returns "YYYY-MM-DD" (Kolkata), or null
function normalizeDateInput(value) {

    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {

        if (isValidDateString(value)) {
            return value;
        }

        return null;
    }

    return getKolkataDateString(value);
}

// Checks a payment date: must be valid and cannot be in the future
function validatePaymentDate(value) {

    const dateString = normalizeDateInput(value);

    if (!dateString) {
        return { error: "Please select a valid payment date" };
    }

    if (dateString > getTodayString()) {
        return { error: "Payment date cannot be a future date" };
    }

    return { dateString: dateString };
}

// Adds weeks or months to a date. Monthly dates keep the anchor day
// (for example the 31st) and use the last day of shorter months.
function addPeriods(dateInput, count, frequency, anchorDay) {

    const dateString = getKolkataDateString(dateInput);

    if (!dateString) {
        return null;
    }

    const parts = dateString.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const day = Number(parts[2]);

    if (frequency === "Weekly") {
        return new Date(Date.UTC(year, month, day + (count * 7)));
    }

    let targetDay = day;

    if (anchorDay) {
        targetDay = anchorDay;
    }

    const totalMonths = month + count;
    const newYear = year + Math.floor(totalMonths / 12);
    const newMonth = ((totalMonths % 12) + 12) % 12;
    const lastDay = new Date(Date.UTC(newYear, newMonth + 1, 0)).getUTCDate();

    if (targetDay > lastDay) {
        targetDay = lastDay;
    }

    return new Date(Date.UTC(newYear, newMonth, targetDay));
}

// Day of month (1-31) of a date in Kolkata timezone
function getDayOfMonth(dateInput) {

    const dateString = getKolkataDateString(dateInput);

    if (!dateString) {
        return null;
    }

    return Number(dateString.substring(8, 10));
}

// Calendar day difference (dueDate - today) using "YYYY-MM-DD" strings
function getCalendarDayDiff(dueDateStr, todayStr) {

    const due = dueDateStr.split("-").map(Number);
    const today = todayStr.split("-").map(Number);

    const dueUtc = Date.UTC(due[0], due[1] - 1, due[2]);
    const todayUtc = Date.UTC(today[0], today[1] - 1, today[2]);

    return Math.round((dueUtc - todayUtc) / (24 * 60 * 60 * 1000));
}

// "2026-11" -> "2026-12"
function getNextMonth(month) {

    let year = Number(month.substring(0, 4));
    let monthNumber = Number(month.substring(5, 7)) + 1;

    if (monthNumber > 12) {
        monthNumber = 1;
        year = year + 1;
    }

    return year + "-" + String(monthNumber).padStart(2, "0");
}

// "2026-12" -> "2026-11"
function getPreviousMonth(month) {

    let year = Number(month.substring(0, 4));
    let monthNumber = Number(month.substring(5, 7)) - 1;

    if (monthNumber < 1) {
        monthNumber = 12;
        year = year - 1;
    }

    return year + "-" + String(monthNumber).padStart(2, "0");
}

// "2026-11" -> "November 2026"
function getMonthLabel(month) {

    if (!isValidMonthString(month)) {
        return month;
    }

    return MONTH_NAMES[Number(month.substring(5, 7)) - 1] + " " + month.substring(0, 4);
}

// "2026-11-25" -> "25 November 2026"
function formatDisplayDate(dateInput) {

    const dateString = getKolkataDateString(dateInput);

    if (!dateString) {
        return "";
    }

    return Number(dateString.substring(8, 10)) + " " +
        MONTH_NAMES[Number(dateString.substring(5, 7)) - 1] + " " +
        dateString.substring(0, 4);
}

function roundMoney(value) {
    return Math.round(Number(value || 0) * 100) / 100;
}

module.exports = {
    TIMEZONE,
    getKolkataDateString,
    getKolkataMonth,
    getTodayString,
    getCurrentMonth,
    isValidDateString,
    isValidMonthString,
    normalizeDateInput,
    validatePaymentDate,
    addPeriods,
    getDayOfMonth,
    getCalendarDayDiff,
    getNextMonth,
    getPreviousMonth,
    getMonthLabel,
    formatDisplayDate,
    roundMoney
};
