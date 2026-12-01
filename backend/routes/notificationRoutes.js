import React, { useEffect, useState, useRef } from "react";
import { Bell } from "lucide-react";
import API_URL from "../api";
import "../styles/Navbar.css";

function Navbar() {

    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const [error, setError] = useState("");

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

                setError("");

            } else {

                setError("Unable to load notifications");

            }

        } catch (error) {

            setError("Unable to load notifications");

        }

    }

    // MARK SINGLE NOTIFICATION AS READ

    async function markAsRead(item) {

        if (item.isRead === true) {
            return;
        }

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

        try {

            const response = await fetch(
                API_URL + "/api/notification/read/" + item._id,
                {
                    method: "PUT",
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            if (response.ok) {

                await fetchNotifications();

                await fetchUnreadCount();

                window.dispatchEvent(
                    new Event("notificationsUpdated")
                );

            } else {

                setError("Unable to mark notification as read");

            }

        } catch (error) {

            setError("Unable to mark notification as read");

        }

    }

    // MARK ALL NOTIFICATIONS AS READ

    async function markAllAsRead() {

        const token = localStorage.getItem("userToken");

        if (!token) {
            return;
        }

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

            if (response.ok) {

                await fetchNotifications();

                await fetchUnreadCount();

                window.dispatchEvent(
                    new Event("notificationsUpdated")
                );

            } else {

                setError("Unable to mark all notifications as read");

            }

        } catch (error) {

            setError("Unable to mark all notifications as read");

        }

    }

    // AUTOMATIC NOTIFICATION REFRESH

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

        }, 60000);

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

    // OPEN AND CLOSE NOTIFICATION DROPDOWN

    function handleBellClick() {

        if (showDropdown === true) {

            setShowDropdown(false);

        } else {

            setShowDropdown(true);

            fetchNotifications();

            fetchUnreadCount();

        }

    }

    // FORMAT NOTIFICATION DATE

    function formatDate(date) {

        if (!date) {
            return "";
        }

        return new Date(date).toLocaleDateString("en-IN");

    }

    let badgeCount = unreadCount;

    if (unreadCount > 99) {

        badgeCount = "99+";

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

                                {badgeCount}

                            </span>

                        )}

                    </button>

                    {showDropdown && (

                        <div className="navbar-notif-dropdown">

                            <div className="navbar-notif-header">

                                <span>Notifications</span>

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

                            {error !== "" && (

                                <p className="navbar-notif-error">

                                    {error}

                                </p>

                            )}

                            {notifications.length === 0 && error === "" && (

                                <div className="navbar-notif-empty">

                                    <Bell size={30} />

                                    <p>No notifications</p>

                                </div>

                            )}

                            {notifications.length > 0 && (

                                <div className="navbar-notif-list">

                                    {notifications.map(function (item) {

                                        let itemClass = "navbar-notif-item";

                                        if (item.isRead === true) {

                                            itemClass = itemClass + " read";

                                        } else {

                                            itemClass = itemClass + " unread";

                                        }

                                        return (

                                            <button
                                                type="button"
                                                key={item._id}
                                                className={itemClass}
                                                onClick={function () {

                                                    markAsRead(item);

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

                                                </div>

                                                {!item.isRead && (

                                                    <span className="navbar-notif-dot">

                                                    </span>

                                                )}

                                            </button>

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