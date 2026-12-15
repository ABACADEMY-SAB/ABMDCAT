
const express = require("express");
const router = express.Router();

const notificationController = require("../controllers/notificationController");

const auth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");


// =====================================
// ADMIN ROUTES
// =====================================

// GET ALL NOTIFICATIONS
router.get(
    "/",
    adminAuth,
    notificationController.getAllNotifications
);

// CREATE NOTIFICATION
router.post(
    "/add",
    adminAuth,
    notificationController.createNotification
);

// DELETE NOTIFICATION
router.delete(
    "/delete/:id",
    adminAuth,
    notificationController.deleteNotification
);

// GET NOTIFICATION BY ID
router.get(
    "/:id",
    adminAuth,
    notificationController.getNotificationById
);


// =====================================
// STUDENT ROUTES
// =====================================

// GET STUDENT NOTIFICATIONS
router.get(
    "/student",
    auth,
    notificationController.getStudentNotifications
);

// GET UNREAD COUNT
router.get(
    "/unread",
    auth,
    notificationController.unreadCount
);

// MARK ALL AS READ
router.put(
    "/read-all",
    auth,
    notificationController.markAllAsRead
);

// MARK ONE AS READ
router.put(
    "/read/:id",
    auth,
    notificationController.markAsRead
);


module.exports = router;
