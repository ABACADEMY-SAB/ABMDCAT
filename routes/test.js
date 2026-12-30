// =====================================
// TEST ROUTES
// =====================================

const express = require("express");

const router = express.Router();

const testController =
    require("../controllers/testController");

const adminAuth = require("../middleware/adminAuth");

// =====================================
// Get All Tests
// =====================================

router.get(
    "/",
    testController.getAllTests
);


// =====================================
// Create Test
// =====================================

router.post(
    "/create",
    testController.createTest
);


// =====================================
// Update Test
// =====================================

router.put(
    "/update/:id",
    testController.updateTest
);


// =====================================
// Schedule Test
// =====================================

router.put(
    "/schedule/:id",
    testController.scheduleTest
);


// =====================================
// Delete Test
// =====================================

router.delete(
    "/delete/:id",
    testController.deleteTest
);


// =====================================
// Start Test
// =====================================

router.post(
    "/start/:id",
    testController.startTest
);


// =====================================
// Save Attempt Answers
// =====================================

router.put(
    "/attempt/:attemptId/answers",
    testController.saveAttemptAnswers
);

// Pause Test Attempt
router.put(
    "/attempt/:attemptId/pause",
    testController.pauseTest
);


// Resume Test Attempt
router.put(
    "/attempt/:attemptId/resume",
    testController.resumeTest
);


// Discard Previous Paused Attempt
router.put(
    "/attempt/:attemptId/discard",
    testController.discardPausedAttempt
);


router.get(
    "/student/:studentId/paused-attempts",
    testController.getPausedAttempts
);


// =====================================
// Submit Attempt
// =====================================

router.post(
    "/attempt/:attemptId/submit",
    testController.submitAttempt
);


// =====================================
// Submit Test
// =====================================

router.post(
    "/submit/:id",
    testController.submitTest
);


// =====================================
// Test History
// =====================================

router.get(
    "/history/:studentId",
    testController.testHistory
);


// =====================================
// Leaderboard
// =====================================

router.get(
    "/leaderboard/:id",
    testController.leaderboard
);


// =====================================
// Review Submitted Test
// =====================================

router.get(
    "/review/:resultId/:studentId",
    testController.getTestReview
);


// =====================================
// Get Test By ID
// IMPORTANT: Keep this LAST
// =====================================

// Admin Official Test Report
router.get(
    "/admin/report/:id",
    adminAuth,
    testController.getTestReport
);

router.get(
    "/:id",
    testController.getTestById
);

module.exports = router;
