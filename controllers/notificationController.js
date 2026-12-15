
// =====================================
// NOTIFICATION CONTROLLER
// =====================================

const Notification = require("../models/notification");


// =====================================
// GET ALL NOTIFICATIONS (ADMIN)
// =====================================

exports.getAllNotifications = (req, res) => {
    Notification.getAll((err, result) => {
        if (err) {
            console.error("Get notifications error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        return res.json({
            success: true,
            notifications: result.rows
        });
    });
};


// =====================================
// GET NOTIFICATION BY ID
// =====================================

exports.getNotificationById = (req, res) => {
    const { id } = req.params;

    Notification.getById(id, (err, result) => {
        if (err) {
            console.error("Get notification error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.json({
            success: true,
            notification: result.rows[0]
        });
    });
};


// =====================================
// GET STUDENT NOTIFICATIONS
// =====================================

exports.getStudentNotifications = (req, res) => {
    const studentId = req.student.id;

    Notification.getByStudentId(studentId, (err, result) => {
        if (err) {
            console.error("Get student notifications error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        return res.json({
            success: true,
            notifications: result.rows
        });
    });
};


// =====================================
// CREATE NOTIFICATION (ADMIN)
// =====================================

exports.createNotification = (req, res) => {
    const {
        title,
        message,
        notification_type,
        student_id
    } = req.body;

    if (!title || !message) {
        return res.status(400).json({
            success: false,
            message: "Title and message are required"
        });
    }

    Notification.create({
        title,
        message,
        notification_type: notification_type || "general",
        student_id: student_id || null,
        is_read: false
    }, (err, result) => {
        if (err) {
            console.error("Create notification error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        return res.status(201).json({
            success: true,
            message: "Notification created successfully",
            notification: result.rows[0]
        });
    });
};


// =====================================
// MARK ONE NOTIFICATION AS READ
// =====================================

exports.markAsRead = (req, res) => {
    const studentId = req.student.id;
    const { id } = req.params;

    Notification.markAsRead(studentId, id, (err, result) => {
        if (err) {
            console.error("Mark notification read error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.json({
            success: true,
            message: "Notification marked as read",
            notification: result.rows[0]
        });
    });
};


// =====================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================

exports.markAllAsRead = (req, res) => {
    const studentId = req.student.id;

    Notification.markAllAsRead(studentId, (err, result) => {
        if (err) {
            console.error("Mark all notifications read error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        return res.json({
            success: true,
            message: "All notifications marked as read",
            updated: result.rowCount
        });
    });
};


// =====================================
// DELETE NOTIFICATION (ADMIN)
// =====================================

exports.deleteNotification = (req, res) => {
    const { id } = req.params;

    Notification.delete(id, (err, result) => {
        if (err) {
            console.error("Delete notification error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (result.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.json({
            success: true,
            message: "Notification deleted successfully"
        });
    });
};


// =====================================
// GET UNREAD NOTIFICATION COUNT
// =====================================

exports.unreadCount = (req, res) => {
    const studentId = req.student.id;

    Notification.unreadCount(studentId, (err, result) => {
        if (err) {
            console.error("Unread count error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        return res.json({
            success: true,
            count: Number(result.rows[0].count)
        });
    });
};
