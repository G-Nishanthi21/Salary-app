import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import API_URL from "../api";
import "../styles/Navbar.css";

function Navbar() {
    const navigate = useNavigate();
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState([]);
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef(null);

    let user = null;
    try {
        user = JSON.parse(localStorage.getItem("userDetails"));
    } catch (e) {
        user = null;
    }

    async function fetchUnreadCount() {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/notification/unread-count`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setUnreadCount(data.count || 0);
            }
        } catch (err) {
            // Silent fail for background badge polling
        }
    }

    async function fetchRecentNotifications() {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/notification/all`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setNotifications((data.notifications || []).slice(0, 5));
            }
        } catch (err) {
            // Ignore network error in dropdown
        }
    }

    useEffect(() => {
        fetchUnreadCount();

        const handleUpdate = () => {
            fetchUnreadCount();
            if (showDropdown) {
                fetchRecentNotifications();
            }
        };

        window.addEventListener("notificationsUpdated", handleUpdate);
        const interval = setInterval(fetchUnreadCount, 60000);

        return () => {
            window.removeEventListener("notificationsUpdated", handleUpdate);
            clearInterval(interval);
        };
    }, [showDropdown]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setShowDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    function handleBellClick() {
        const nextState = !showDropdown;
        setShowDropdown(nextState);
        if (nextState) {
            fetchRecentNotifications();
            fetchUnreadCount();
        }
    }

    return (
        <div className="navbar">
            <div className="navbar-left">
                <div className="logo">₹</div>
                <div>
                    <h3>Cresendo</h3>
                    <p>Manage your money</p>
                </div>
            </div>

            <div className="navbar-right-section">
                <div className="navbar-welcome">
                    <span>Welcome,</span>
                    <h4>{user ? user.fullName : "User"}</h4>
                </div>

                <div className="navbar-bell-wrapper" ref={dropdownRef}>
                    <div className="navbar-right" onClick={handleBellClick} title="Notifications">
                        <Bell size={21} />
                        {unreadCount > 0 && (
                            <span className="navbar-bell-badge">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </div>

                    {showDropdown && (
                        <div className="navbar-notif-dropdown">
                            <div className="navbar-notif-header">
                                <span>Notifications</span>
                                <button
                                    onClick={() => {
                                        setShowDropdown(false);
                                        navigate("/notifications");
                                    }}
                                >
                                    View All
                                </button>
                            </div>

                            {notifications.length === 0 ? (
                                <div className="navbar-notif-empty">No notifications</div>
                            ) : (
                                <div className="navbar-notif-list">
                                    {notifications.map((item) => (
                                        <div
                                            key={item._id}
                                            className={`navbar-notif-item ${item.isRead ? "read" : "unread"}`}
                                            onClick={() => {
                                                setShowDropdown(false);
                                                navigate("/notifications");
                                            }}
                                        >
                                            <p>{item.message}</p>
                                        </div>
                                    ))}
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
