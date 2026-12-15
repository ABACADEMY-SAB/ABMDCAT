const express = require("express");
const router = express.Router();

const notificationController = require("../controllers/notificationController");

const auth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// =====================================
// STUDENT ROUTES
// Keep these BEFORE /:id
// =====================================

router.get("/student", auth, notificationController.getStudentNotifications);

router.get("/unread", auth, notificationController.unreadCount);

router.put("/read-all", auth, notificationController.markAllAsRead);

router.put("/read/:id", auth, notificationController.markAsRead);


// =====================================
// ADMIN ROUTES
// =====================================

router.get("/", adminAuth, notificationController.getAllNotifications);

router.post("/add", adminAuth, notificationController.createNotification);

router.delete("/delete/:id", adminAuth, notificationController.deleteNotification);

// IMPORTANT: Dynamic route must remain LAST
router.get("/:id", adminAuth, notificationController.getNotificationById);


module.exports = router;
