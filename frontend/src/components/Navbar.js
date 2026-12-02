import React, { useEffect, useState, useRef } from "react";
import { Bell } from "lucide-react";
import API_URL from "../api";
import "../styles/Navbar.css";

function Navbar() {

    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [notifError, setNotifError] = useState("");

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

            if (response.ok) {

                const data = await response.json();

                setUnreadCount(data.count || 0);

            }

        } catch (error) {

            console.log("Unable to get notification count");

        }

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

            if (response.ok) {

                const data = await response.json();

                setNotifications(data.notifications || []);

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

        return function () {

            window.removeEventListener(
                "notificationsUpdated",
                handleUpdate
            );

            clearInterval(interval);

        };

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
                        {user ? user.fullName : "User"}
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

        </div>

    );

}

export default Navbar;