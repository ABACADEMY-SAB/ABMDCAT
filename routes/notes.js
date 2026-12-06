
const express = require("express");
const router = express.Router();

const notesController = require("../controllers/notesController");
const adminAuth = require("../middleware/adminAuth");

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

// Buy Note
router.post("/buy/:id", notesController.buyNote);

// Download Note
router.get("/download/:id", notesController.downloadNote);

// Purchase History
router.get("/purchases/:studentId", notesController.purchaseHistory);

// Note Categories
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
