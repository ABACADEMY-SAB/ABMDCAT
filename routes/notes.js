
const express = require("express");
const router = express.Router();

const notesController = require("../controllers/notesController");
const adminAuth = require("../middleware/adminAuth");
const auth = require("../middleware/auth");

// Get All Notes - Public
router.get("/", notesController.getAllNotes);

// Add Note - Admin Only
router.post(
    "/add",
    adminAuth,
    require("../controllers/uploadController").pdfUploadMiddleware,
    notesController.addNote
);

// Update Note - Admin Only
router.put(
    "/update/:id",
    adminAuth,
    require("../controllers/uploadController").pdfUploadMiddleware,
    notesController.updateNote
);

// Delete Note - Admin Only
router.delete(
    "/delete/:id",
    adminAuth,
    notesController.deleteNote
);

// Buy Note - Student Only
router.post(
    "/buy/:id",
    auth,
    notesController.buyNote
);

// Download Note - Student Only
router.get(
    "/download/:id",
    auth,
    notesController.downloadNote
);

// Purchase History - Student Only
router.get(
    "/purchases/:studentId",
    auth,
    notesController.purchaseHistory
);

// Note Categories - Public
router.get("/categories", notesController.categories);

// Upload PDF - Admin Only
router.post(
    "/upload-pdf",
    adminAuth,
    notesController.uploadPdf
);

// Get Note By ID - Public (MUST BE LAST)
router.get("/:id", notesController.getNoteById);

module.exports = router;
