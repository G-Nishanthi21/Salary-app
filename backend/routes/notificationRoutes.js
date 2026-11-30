
const express = require("express");
const router = express.Router();

const Notification = require("../models/Notification");
const auth = require("../middlewaree/auth");


router.get("/all", auth, async function (req, res) {
    try {
        const notifications = await Notification.find({
            userId: req.userId
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "Notifications fetched successfully",
            notifications: notifications
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to fetch notifications"
        });
    }
});


router.get("/unread-count", auth, async function (req, res) {
    try {
        const count = await Notification.countDocuments({
            userId: req.userId,
            isRead: false
        });

        res.status(200).json({
            message: "Unread count fetched successfully",
            count: count
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to get unread count"
        });
    }
});


router.put("/read/:id", auth, async function (req, res) {
    try {
        const notification = await Notification.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.userId
            },
            {
                isRead: true
            },
            {
                new: true
            }
        );

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            message: "Notification marked as read",
            notification: notification
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update notification"
        });
    }
});


router.put("/read-all", auth, async function (req, res) {
    try {
        await Notification.updateMany(
            {
                userId: req.userId,
                isRead: false
            },
            {
                isRead: true
            }
        );

        res.status(200).json({
            message: "All notifications marked as read"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update notifications"
        });
    }
});


router.delete("/delete/:id", auth, async function (req, res) {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            userId: req.userId
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        res.status(200).json({
            message: "Notification deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete notification"
        });
    }
});


module.exports = router;
