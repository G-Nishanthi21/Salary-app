import React, { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import API_URL from "../api";
import "../styles/Notifications.css";

function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function fetchNotifications() {
        const token = localStorage.getItem("userToken");
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_URL}/api/notification/all`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            const data = await response.json();
            if (response.ok) {
                setNotifications(data.notifications || []);
                setError("");
            } else {
                setError(data.message || "Failed to load notifications");
            }
        } catch (err) {
            setError("Unable to connect to server");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        fetchNotifications();
    }, []);

    async function markAsRead(id) {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/notification/read/${id}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (response.ok) {
                setNotifications((prev) =>
                    prev.map((item) =>
                        item._id === id ? { ...item, isRead: true } : item
                    )
                );
                window.dispatchEvent(new Event("notificationsUpdated"));
            }
        } catch (err) {
            setError("Failed to update notification");
        }
    }

    async function markAllAsRead() {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/notification/read-all`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (response.ok) {
                setNotifications((prev) =>
                    prev.map((item) => ({ ...item, isRead: true }))
                );
                window.dispatchEvent(new Event("notificationsUpdated"));
            }
        } catch (err) {
            setError("Failed to mark all as read");
        }
    }

    async function deleteNotification(id) {
        const token = localStorage.getItem("userToken");
        if (!token) return;

        try {
            const response = await fetch(`${API_URL}/api/notification/delete/${id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (response.ok) {
                setNotifications((prev) => prev.filter((item) => item._id !== id));
                window.dispatchEvent(new Event("notificationsUpdated"));
            }
        } catch (err) {
            setError("Failed to delete notification");
        }
    }

    function formatTime(dateStr) {
        if (!dateStr) return "";
        return new Date(dateStr).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short"
        });
    }

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return (
        <div className="notifications-page">
            <div className="notifications-header">
                <div>
                    <h2>Notifications</h2>
                    <p>Loan payment reminders and account alerts</p>
                </div>

                {unreadCount > 0 && (
                    <button className="mark-all-btn" onClick={markAllAsRead}>
                        <CheckCheck size={16} />
                        <span>Mark All as Read</span>
                    </button>
                )}
            </div>

            {error && <div className="notifications-error">{error}</div>}

            {loading ? (
                <div className="notifications-empty">Loading notifications...</div>
            ) : notifications.length === 0 ? (
                <div className="notifications-empty">
                    <Bell size={36} />
                    <h4>No notifications yet</h4>
                    <p>Loan payment reminders will appear here 3 days before and on the due date.</p>
                </div>
            ) : (
                <div className="notifications-list">
                    {notifications.map((item) => (
                        <div
                            key={item._id}
                            className={`notification-card ${item.isRead ? "read" : "unread"}`}
                        >
                            <div className="notification-card-left">
                                <div className="notification-icon">
                                    <Bell size={18} />
                                </div>
                                <div className="notification-content">
                                    <div className="notification-top-row">
                                        <span className="notification-badge">
                                            {item.type === "due" ? "Due Today" : "Upcoming Due (3 Days)"}
                                        </span>
                                        {!item.isRead && <span className="unread-dot">New</span>}
                                    </div>
                                    <p className="notification-message">{item.message}</p>
                                    <span className="notification-time">{formatTime(item.createdAt)}</span>
                                </div>
                            </div>

                            <div className="notification-actions">
                                {!item.isRead && (
                                    <button
                                        className="notif-action-btn"
                                        title="Mark as read"
                                        onClick={() => markAsRead(item._id)}
                                    >
                                        <Check size={16} />
                                    </button>
                                )}
                                <button
                                    className="notif-action-btn delete"
                                    title="Delete"
                                    onClick={() => deleteNotification(item._id)}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default Notifications;
