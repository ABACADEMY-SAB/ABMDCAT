
const express = require("express");
const router = express.Router();

const notesController = require("../controllers/notesController");
const packageController = require("../controllers/notePackageController");
const adminAuth = require("../middleware/adminAuth");
const auth = require("../middleware/auth");

const uploadController = require("../controllers/uploadController");

// =====================================
// NEW NOTES PACKAGE APIs
// =====================================

// Public: Available packages
router.get("/packages", packageController.getPackages);

// Admin: All packages (including unavailable)
router.get(
    "/packages/admin",
    adminAuth,
    packageController.getAllPackages
);

// Public: Package details
router.get("/packages/:id", packageController.getPackageById);

// Admin: Add package
router.post(
    "/packages",
    adminAuth,
    packageController.addPackage
);

// Admin: Update package
router.put(
    "/packages/:id",
    adminAuth,
    packageController.updatePackage
);

// Admin: Delete package
router.delete(
    "/packages/:id",
    adminAuth,
    packageController.deletePackage
);

// =====================================
// SAMPLE PAGE APIs
// =====================================

// Public: Active sample pages
router.get("/sample-pages", packageController.getSamplePages);

// Admin: All sample pages
router.get(
    "/sample-pages/admin",
    adminAuth,
    packageController.getAllSamplePages
);

// Admin: Add sample page
router.post(
    "/sample-pages",
    adminAuth,
    packageController.addSamplePage
);

// Admin: Update sample page
router.put(
    "/sample-pages/:id",
    adminAuth,
    packageController.updateSamplePage
);

// Admin: Delete sample page
router.delete(
    "/sample-pages/:id",
    adminAuth,
    packageController.deleteSamplePage
);

// =====================================
// NOTES IMAGE UPLOAD
// =====================================

router.post(
    "/upload-image",
    adminAuth,
    uploadController.imageUploadMiddleware,
    packageController.uploadImage
);

// =====================================
// UPLOAD COMPLETE SAMPLE CHAPTER
// ADMIN - MULTIPLE IMAGES
// =====================================

router.post(
    "/upload-sample-chapter",
    adminAuth,
    uploadController.imagesUploadMiddleware,
    packageController.uploadSampleChapter
);

// =====================================
// EXISTING NOTES APIs (TEMPORARILY KEPT)
// =====================================

router.get("/", notesController.getAllNotes);

router.post(
    "/add",
    adminAuth,
    uploadController.pdfUploadMiddleware,
    notesController.addNote
);

router.put(
    "/update/:id",
    adminAuth,
    uploadController.pdfUploadMiddleware,
    notesController.updateNote
);

router.delete(
    "/delete/:id",
    adminAuth,
    notesController.deleteNote
);

router.post(
    "/buy/:id",
    auth,
    notesController.buyNote
);

router.get(
    "/download/:id",
    auth,
    notesController.downloadNote
);

router.get(
    "/purchases/:studentId",
    auth,
    notesController.purchaseHistory
);

router.get("/categories", notesController.categories);

router.post(
    "/upload-pdf",
    adminAuth,
    notesController.uploadPdf
);

// Keep this single-parameter route last
router.get("/:id", notesController.getNoteById);

module.exports = router;
