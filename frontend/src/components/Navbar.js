import React, { useEffect, useState, useRef } from "react";
import { Bell, X } from "lucide-react";
import API_URL from "../api";
import { getTodayDate, handleSessionExpired } from "../utils/helpers";
import "../styles/Navbar.css";

function Navbar() {

    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [notifError, setNotifError] = useState("");

    // Pop-up loan reminders shown in the top-right corner
    const [toasts, setToasts] = useState([]);
    const toastTimers = useRef([]);

    const dropdownRef = useRef(null);

    let user = null;

    try {

        user = JSON.parse(localStorage.getItem("userDetails"));

    } catch (e) {

        user = null;

    }

    // GET UNREAD NOTIFICATION COUNT

    async function fetchUnreadCount() {

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

        try {

            const response = await fetch(
                API_URL + "/api/notification/unread-count",
                {
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {
                handleSessionExpired();
                return;
            }

            if (response.ok) {

                const data = await response.json();

                setUnreadCount(data.count || 0);

            }

        } catch (error) {

            console.log("Unable to get notification count");

        }

    }

    // POP-UP LOAN REMINDERS
    // Reminders for Money Lent, Money Borrowed and Loan Management installments
    // (3 days before the due date and on the due date) pop up once in the
    // top-right corner. The ids already shown are remembered in this browser.

    const LOAN_REMINDER_SOURCES = ["Loan", "Lent", "Borrowed"];
    const SHOWN_TOASTS_KEY = "shownReminderToasts";

    function getShownToastIds() {

        try {
            const saved = JSON.parse(localStorage.getItem(SHOWN_TOASTS_KEY));

            if (Array.isArray(saved)) {
                return saved;
            }
        } catch (error) {
            // Ignore storage errors
        }

        return [];
    }

    function saveShownToastIds(ids) {

        try {
            // Keep only the latest 200 ids
            localStorage.setItem(SHOWN_TOASTS_KEY, JSON.stringify(ids.slice(-200)));
        } catch (error) {
            // Ignore storage errors
        }

    }

    // "Due Today", "Due Tomorrow" or "Due in 3 Days" from the reminder's due date
    function getToastLabel(item) {

        if (item.type === "due" || !item.dueDateKey) {
            return item.type === "due" ? "Due Today" : "Due Soon";
        }

        const due = item.dueDateKey.split("-").map(Number);
        const today = getTodayDate().split("-").map(Number);

        const days = Math.round(
            (Date.UTC(due[0], due[1] - 1, due[2]) - Date.UTC(today[0], today[1] - 1, today[2])) /
            (24 * 60 * 60 * 1000)
        );

        if (days <= 0) {
            return "Due Today";
        }

        if (days === 1) {
            return "Due Tomorrow";
        }

        return "Due in " + days + " Days";
    }

    function closeToast(id) {

        setToasts(function (previous) {

            const updated = [];

            previous.forEach(function (item) {
                if (item._id !== id) {
                    updated.push(item);
                }
            });

            return updated;
        });

    }

    function showNewReminderToasts(list) {

        const shownIds = getShownToastIds();
        const newReminders = [];

        list.forEach(function (item) {

            const isLoanReminder =
                (item.type === "pre_due" || item.type === "due") &&
                LOAN_REMINDER_SOURCES.indexOf(item.sourceType) !== -1;

            if (isLoanReminder && !item.isRead && shownIds.indexOf(item._id) === -1) {
                newReminders.push(item);
            }

        });

        if (newReminders.length === 0) {
            return;
        }

        newReminders.forEach(function (item) {
            shownIds.push(item._id);
        });

        saveShownToastIds(shownIds);

        setToasts(function (previous) {

            const combined = [];

            newReminders.forEach(function (item) {
                combined.push(item);
            });

            previous.forEach(function (item) {

                let alreadyAdded = false;

                combined.forEach(function (added) {
                    if (added._id === item._id) {
                        alreadyAdded = true;
                    }
                });

                if (!alreadyAdded) {
                    combined.push(item);
                }

            });

            // Show at most 3 pop-ups at a time (newest first)
            return combined.slice(0, 3);
        });

        // "3 days before" reminders close by themselves after 12 seconds.
        // "Due today" reminders stay until the user closes them.
        newReminders.forEach(function (item) {

            if (item.type === "pre_due") {

                const timer = setTimeout(function () {
                    closeToast(item._id);
                }, 12000);

                toastTimers.current.push(timer);
            }

        });

    }

    // GET ALL NOTIFICATIONS

    async function fetchNotifications() {

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

        try {

            const response = await fetch(
                API_URL + "/api/notification/all",
                {
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (response.status === 401) {
                handleSessionExpired();
                return;
            }

            if (response.ok) {

                const data = await response.json();

                setNotifications(data.notifications || []);

                showNewReminderToasts(data.notifications || []);

            }

        } catch (error) {

            console.log("Unable to load notifications");

        }

    }

    // LOAD NOTIFICATIONS AUTOMATICALLY

    useEffect(function () {

        fetchUnreadCount();

        fetchNotifications();

        function handleUpdate() {

            fetchUnreadCount();

            fetchNotifications();

        }

        window.addEventListener(
            "notificationsUpdated",
            handleUpdate
        );

        const interval = setInterval(function () {

            fetchUnreadCount();

            fetchNotifications();

        }, 30000);

        const timers = toastTimers.current;

        return function () {

            window.removeEventListener(
                "notificationsUpdated",
                handleUpdate
            );

            clearInterval(interval);

            timers.forEach(function (timer) {
                clearTimeout(timer);
            });

        };

        // Runs once when the Navbar loads
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // CLOSE DROPDOWN WHEN CLICKING OUTSIDE

    useEffect(function () {

        function handleClickOutside(event) {

            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {

                setShowDropdown(false);

            }

        }

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return function () {

            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );

        };

    }, []);

    // OPEN AND CLOSE NOTIFICATIONS

    function handleBellClick() {

        if (showDropdown === true) {

            setShowDropdown(false);

        } else {

            setShowDropdown(true);

            fetchNotifications();

            fetchUnreadCount();

        }

    }

    // MARK ONE NOTIFICATION AS READ

    async function markAsRead(id) {

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

        closeToast(id);

        // Update the screen immediately, then confirm with the server
        setNotifications(function (previous) {

            return previous.map(function (item) {

                if (item._id === id) {
                    return { ...item, isRead: true };
                }

                return item;
            });

        });

        setUnreadCount(function (previous) {
            return previous > 0 ? previous - 1 : 0;
        });

        try {

            const response = await fetch(
                API_URL + "/api/notification/read/" + id,
                {
                    method: "PUT",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (!response.ok) {
                setNotifError("Unable to update notification");
            } else {
                setNotifError("");
            }

        } catch (error) {

            setNotifError("Unable to update notification");

        }

        fetchUnreadCount();

    }

    // MARK ALL NOTIFICATIONS AS READ

    async function markAllAsRead() {

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

        setNotifications(function (previous) {
            return previous.map(function (item) {
                return { ...item, isRead: true };
            });
        });

        setUnreadCount(0);

        setToasts([]);

        try {

            const response = await fetch(
                API_URL + "/api/notification/read-all",
                {
                    method: "PUT",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (!response.ok) {
                setNotifError("Unable to update notifications");
            } else {
                setNotifError("");
            }

        } catch (error) {

            setNotifError("Unable to update notifications");

        }

        fetchUnreadCount();

    }

    // DISPLAY NOTIFICATION DATE

    function formatDate(date) {

        if (!date) {
            return "";
        }

        return new Date(date).toLocaleDateString("en-IN");

    }

    return (

        <div className="navbar">

            <div className="navbar-left">

                <div className="logo">
                    ₹
                </div>

                <div>

                    <h3>Cresendo</h3>

                    <p>Manage your money</p>

                </div>

            </div>

            <div className="navbar-right-section">

                <div className="navbar-welcome">

                    <span>Welcome,</span>

                    <h4>
                        {user ? (user.fullName || user.name || String(user.email || "User").split("@")[0]) : "User"}
                    </h4>

                </div>

                <div
                    className="navbar-bell-wrapper"
                    ref={dropdownRef}
                >

                    <button
                        type="button"
                        className="navbar-right"
                        onClick={handleBellClick}
                        title="Notifications"
                        aria-label="Notifications"
                        aria-expanded={showDropdown}
                    >

                        <Bell size={21} />

                        {unreadCount > 0 && (

                            <span className="navbar-bell-badge">

                                {unreadCount > 99
                                    ? "99+"
                                    : unreadCount}

                            </span>

                        )}

                    </button>

                    {showDropdown && (

                        <div className="navbar-notif-dropdown">

                            <div className="navbar-notif-header">

                                <span>Notifications</span>

                                <div className="navbar-notif-header-right">

                                    {unreadCount > 0 && (

                                        <span className="navbar-notif-count">

                                            {unreadCount} New

                                        </span>

                                    )}

                                    {unreadCount > 0 && (

                                        <button
                                            type="button"
                                            className="navbar-mark-all"
                                            onClick={markAllAsRead}
                                        >
                                            Mark all as read
                                        </button>

                                    )}

                                </div>

                            </div>

                            {notifError !== "" && (

                                <p className="navbar-notif-error">{notifError}</p>

                            )}

                            {notifications.length === 0 ? (

                                <div className="navbar-notif-empty">

                                    <Bell size={30} />

                                    <p>No notifications</p>

                                </div>

                            ) : (

                                <div className="navbar-notif-list">

                                    {notifications.map(function (item) {

                                        let itemClass = "navbar-notif-item";

                                        if (item.isRead) {

                                            itemClass = itemClass + " read";

                                        } else {

                                            itemClass = itemClass + " unread";

                                        }

                                        return (

                                            <div
                                                key={item._id}
                                                className={itemClass}
                                                onClick={function () {
                                                    if (!item.isRead) {
                                                        markAsRead(item._id);
                                                    }
                                                }}
                                            >

                                                <div className="navbar-notif-icon">

                                                    <Bell size={18} />

                                                </div>

                                                <div className="navbar-notif-content">

                                                    <h4>
                                                        {item.title || "Reminder"}
                                                    </h4>

                                                    <p>
                                                        {item.message}
                                                    </p>

                                                    <span className="navbar-notif-date">

                                                        {formatDate(item.createdAt)}

                                                    </span>

                                                    {!item.isRead && (

                                                        <button
                                                            type="button"
                                                            className="navbar-notif-read-btn"
                                                            onClick={function (event) {
                                                                event.stopPropagation();
                                                                markAsRead(item._id);
                                                            }}
                                                        >
                                                            Mark as read
                                                        </button>

                                                    )}

                                                </div>

                                                {!item.isRead && (

                                                    <span className="navbar-notif-dot">

                                                    </span>

                                                )}

                                            </div>

                                        );

                                    })}

                                </div>

                            )}

                        </div>

                    )}

                </div>

            </div>

            {toasts.length > 0 && !showDropdown && (

                <div className="reminder-toast-stack" role="status" aria-live="polite">

                    {toasts.map(function (item) {

                        const isDueToday = item.type === "due";

                        return (

                            <div
                                key={item._id}
                                className={isDueToday ? "reminder-toast reminder-toast-due" : "reminder-toast reminder-toast-soon"}
                            >

                                <div className="reminder-toast-icon">
                                    <Bell size={18} />
                                </div>

                                <div className="reminder-toast-body">

                                    <span className="reminder-toast-tag">
                                        {getToastLabel(item)}
                                    </span>

                                    <h4>{item.title || "Loan Reminder"}</h4>

                                    <p>{item.message}</p>

                                    <button
                                        type="button"
                                        className="reminder-toast-read"
                                        onClick={function () {
                                            markAsRead(item._id);
                                        }}
                                    >
                                        Mark as read
                                    </button>

                                </div>

                                <button
                                    type="button"
                                    className="reminder-toast-close"
                                    aria-label="Close reminder"
                                    onClick={function () {
                                        closeToast(item._id);
                                    }}
                                >
                                    <X size={16} />
                                </button>

                            </div>

                        );

                    })}

                </div>

            )}

        </div>

    );

}

export default Navbar;