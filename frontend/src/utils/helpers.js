import API_URL from "../api";

// Shared helper functions used by the Cresendo pages.
// All dates use the Asia/Kolkata timezone.

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

// Returns true when the saved login token is missing, broken or past its expiry time.
// The token's expiry ("exp") is stored inside the token itself.
export function isTokenExpired(token) {

    if (!token) {
        return true;
    }

    try {

        const payloadPart = token.split(".")[1];
        const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(window.atob(base64));

        if (!payload.exp) {
            return false;
        }

        return Date.now() >= payload.exp * 1000;

    } catch (error) {

        return true;

    }
}

// Clears the login and sends the user to the login page with a message
export function handleSessionExpired() {

    localStorage.removeItem("userToken");
    localStorage.removeItem("userDetails");

    if (window.location.pathname !== "/login") {
        window.location.href = "/login?expired=1";
    }
}

// Sends a request to the backend with the login token.
// Throws an Error with the server message when the request fails.
export async function apiRequest(path, method, body) {

    const token = localStorage.getItem("userToken");

    if (!token) {
        throw new Error("Please login again");
    }

    const options = {
        method: method || "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token
        }
    };

    if (body !== undefined) {
        options.body = JSON.stringify(body);
    }

    let response;

    try {
        response = await fetch(API_URL + path, options);
    } catch (error) {
        throw new Error("Unable to connect to server. Please try again.");
    }

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        data = {};
    }

    // 401 = login token expired or invalid -> go back to the login page
    if (response.status === 401) {
        handleSessionExpired();
        throw new Error("Your session has expired. Please login again.");
    }

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    if (localStorage.getItem("userToken") !== token) {
        throw new Error("Login session changed");
    }

    return data;
}

// "YYYY-MM-DD" of any date in Asia/Kolkata timezone
export function toDateString(dateInput) {

    if (!dateInput) {
        return "";
    }

    if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
        return dateInput;
    }

    const date = new Date(dateInput);

    if (isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);
}

export function getTodayDate() {
    return toDateString(new Date());
}

export function getCurrentMonth() {
    return getTodayDate().substring(0, 7);
}

export function isValidDate(value) {

    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parts = value.split("-");

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    if (year < 1900 || year > 9999) {
        return false;
    }

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() === year &&
        date.getMonth() === month - 1 &&
        date.getDate() === day
    ) {
        return true;
    }

    return false;
}

// "2026-11-25" -> "25 November 2026"
export function formatDate(dateInput) {

    const dateString = toDateString(dateInput);

    if (!dateString) {
        return "-";
    }

    const year = dateString.substring(0, 4);
    const month = Number(dateString.substring(5, 7));
    const day = Number(dateString.substring(8, 10));

    return day + " " + MONTH_NAMES[month - 1] + " " + year;
}

// "2026-11" -> "November 2026"
export function formatMonth(month) {

    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        return month || "";
    }

    return MONTH_NAMES[Number(month.substring(5, 7)) - 1] + " " + month.substring(0, 4);
}

// 100000 -> "₹1,00,000"
export function formatMoney(amount) {

    const value = Math.round(Number(amount || 0) * 100) / 100;

    if (value < 0) {
        return "- ₹" + Math.abs(value).toLocaleString("en-IN");
    }

    return "₹" + value.toLocaleString("en-IN");
}

// Asks the Navbar bell to refresh its notifications
export function refreshNotifications() {
    window.dispatchEvent(new Event("notificationsUpdated"));
}
