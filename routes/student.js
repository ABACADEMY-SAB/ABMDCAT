// =====================================
// STUDENT ROUTES
// =====================================

const express = require("express");

const router = express.Router();

const studentController =
    require("../controllers/studentController");

const auth = require("../middleware/auth");


// =====================================
// Student Registration
// =====================================

router.post(
    "/register",
    studentController.register
);


// =====================================
// Student Login
// =====================================

router.post(
    "/login",
    studentController.login
);


// =====================================
// Student Dashboard
// =====================================

router.get(
    "/dashboard",
    auth,
    studentController.dashboard
);


// =====================================
// Student Profile
// =====================================

router.get(
    "/profile",
    auth,
    studentController.profile
);


// =====================================
// Update Profile
// =====================================

router.put(
    "/profile",
    auth,
    studentController.updateProfile
);


// =====================================
// Update Student Name
// =====================================

router.put(
    "/name",
    auth,
    studentController.updateName
);


// =====================================
// Change Password
// =====================================

router.put(
    "/change-password",
    auth,
    studentController.changePassword
);


// =====================================
// Student Statistics
// =====================================

router.get(
    "/statistics",
    studentController.statistics
);


// =====================================
// Delete Account
// =====================================

router.delete(
    "/account",
    studentController.deleteAccount
);


// =====================================
// Logout
// =====================================

router.post(
    "/logout",
    studentController.logout
);


module.exports = router;
