const NotePackage = require("../models/NotePackage");

// =====================================
// GET AVAILABLE PACKAGES - PUBLIC
// =====================================

exports.getPackages = (req, res) => {
    NotePackage.getAllPackages((err, result) => {
        if (err) {
            console.error("Get packages error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        res.json({
            success: true,
            packages: result.rows.filter(p => p.is_available)
        });
    });
};

// =====================================
// GET ALL PACKAGES - ADMIN
// =====================================

exports.getAllPackages = (req, res) => {
    NotePackage.getAllPackages((err, result) => {
        if (err) {
            console.error("Get all packages error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        res.json({
            success: true,
            packages: result.rows
        });
    });
};

// =====================================
// GET PACKAGE BY ID
// =====================================

exports.getPackageById = (req, res) => {
    NotePackage.getPackageById(req.params.id, (err, result) => {
        if (err) {
            console.error("Get package error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Package not found"
            });
        }

        res.json({
            success: true,
            package: result.rows[0]
        });
    });
};

// =====================================
// ADD PACKAGE - ADMIN
// =====================================

exports.addPackage = (req, res) => {
    const {
        package_type,
        class_level,
        subject,
        title,
        description,
        price,
        cover_image,
        is_available
    } = req.body;

    if (!package_type || !class_level || !title || price === undefined) {
        return res.status(400).json({
            success: false,
            message: "Package type, class, title and price are required"
        });
    }

    if (!["subject", "class_science", "full_mdcat"].includes(package_type)) {
        return res.status(400).json({
            success: false,
            message: "Invalid package type"
        });
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid package price"
        });
    }

    NotePackage.createPackage({
        package_type,
        class_level,
        subject,
        title,
        description,
        price: numericPrice,
        cover_image,
        is_available: is_available !== false && is_available !== "false"
    }, (err, result) => {
        if (err) {
            console.error("Add package error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not create package"
            });
        }

        res.status(201).json({
            success: true,
            message: "Package created successfully",
            package: result.rows[0]
        });
    });
};

// =====================================
// UPDATE PACKAGE - ADMIN
// =====================================

exports.updatePackage = (req, res) => {
    const {
        package_type,
        class_level,
        subject,
        title,
        description,
        price,
        cover_image,
        is_available
    } = req.body;

    if (!package_type || !class_level || !title || price === undefined) {
        return res.status(400).json({
            success: false,
            message: "Package type, class, title and price are required"
        });
    }

    if (!["subject", "class_science", "full_mdcat"].includes(package_type)) {
        return res.status(400).json({
            success: false,
            message: "Invalid package type"
        });
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid package price"
        });
    }

    NotePackage.updatePackage(req.params.id, {
        package_type,
        class_level,
        subject,
        title,
        description,
        price: numericPrice,
        cover_image,
        is_available: is_available !== false && is_available !== "false"
    }, (err, result) => {
        if (err) {
            console.error("Update package error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not update package"
            });
        }

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Package not found"
            });
        }

        res.json({
            success: true,
            message: "Package updated successfully",
            package: result.rows[0]
        });
    });
};

// =====================================
// DELETE PACKAGE - ADMIN
// =====================================

exports.deletePackage = (req, res) => {
    NotePackage.deletePackage(req.params.id, (err, result) => {
        if (err) {
            console.error("Delete package error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not delete package"
            });
        }

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Package not found"
            });
        }

        res.json({
            success: true,
            message: "Package deleted successfully"
        });
    });
};

// =====================================
// GET SAMPLE PAGES - PUBLIC
// =====================================

exports.getSamplePages = (req, res) => {
    const { class_level, subject, chapter } = req.query;

    NotePackage.getAllSamplePages((err, result) => {
        if (err) {
            console.error("Get sample pages error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        let pages = result.rows.filter(page => page.is_active);

        if (class_level) {
            pages = pages.filter(page => page.class_level === class_level);
        }

        if (subject) {
            pages = pages.filter(
                page => page.subject.toLowerCase() === subject.toLowerCase()
            );
        }

        if (chapter) {
            pages = pages.filter(
                page => page.chapter.toLowerCase() === chapter.toLowerCase()
            );
        }

        res.json({
            success: true,
            pages
        });
    });
};

// =====================================
// GET ALL SAMPLE PAGES - ADMIN
// =====================================

exports.getAllSamplePages = (req, res) => {
    NotePackage.getAllSamplePages((err, result) => {
        if (err) {
            console.error("Get all sample pages error:", err);
            return res.status(500).json({
                success: false,
                message: "Database error"
            });
        }

        res.json({
            success: true,
            pages: result.rows
        });
    });
};

// =====================================
// ADD SAMPLE PAGE - ADMIN
// =====================================

exports.addSamplePage = (req, res) => {
    const {
        class_level,
        subject,
        chapter,
        page_number,
        image_path,
        is_active
    } = req.body;

    const pageNumber = Number(page_number);

    if (
        !class_level || !subject || !chapter ||
        !Number.isInteger(pageNumber) || pageNumber < 1 ||
        !image_path
    ) {
        return res.status(400).json({
            success: false,
            message: "Class, subject, chapter, page number and image are required"
        });
    }

    NotePackage.createSamplePage({
        class_level,
        subject,
        chapter,
        page_number: pageNumber,
        image_path,
        is_active: is_active !== false && is_active !== "false"
    }, (err, result) => {
        if (err) {
            console.error("Add sample page error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not add sample page"
            });
        }

        res.status(201).json({
            success: true,
            message: "Sample page added successfully",
            page: result.rows[0]
        });
    });
};

// =====================================
// UPDATE SAMPLE PAGE - ADMIN
// =====================================

exports.updateSamplePage = (req, res) => {
    const {
        class_level,
        subject,
        chapter,
        page_number,
        image_path,
        is_active
    } = req.body;

    const pageNumber = Number(page_number);

    if (
        !class_level || !subject || !chapter ||
        !Number.isInteger(pageNumber) || pageNumber < 1 ||
        !image_path
    ) {
        return res.status(400).json({
            success: false,
            message: "Class, subject, chapter, page number and image are required"
        });
    }

    NotePackage.updateSamplePage(req.params.id, {
        class_level,
        subject,
        chapter,
        page_number: pageNumber,
        image_path,
        is_active: is_active !== false && is_active !== "false"
    }, (err, result) => {
        if (err) {
            console.error("Update sample page error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not update sample page"
            });
        }

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Sample page not found"
            });
        }

        res.json({
            success: true,
            message: "Sample page updated successfully",
            page: result.rows[0]
        });
    });
};

// =====================================
// DELETE SAMPLE PAGE - ADMIN
// =====================================

exports.deleteSamplePage = (req, res) => {
    NotePackage.deleteSamplePage(req.params.id, (err, result) => {
        if (err) {
            console.error("Delete sample page error:", err);
            return res.status(500).json({
                success: false,
                message: "Could not delete sample page"
            });
        }

        if (!result.rows.length) {
            return res.status(404).json({
                success: false,
                message: "Sample page not found"
            });
        }

        res.json({
            success: true,
            message: "Sample page deleted successfully"
        });
    });
};

// =====================================
// UPLOAD NOTES IMAGE - ADMIN
// =====================================

exports.uploadImage = (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Please select an image"
        });
    }

    res.status(201).json({
        success: true,
        message: "Image uploaded successfully",
        image_path: "/uploads/" + req.file.filename
    });
};

// =====================================
// UPLOAD COMPLETE SAMPLE CHAPTER
// ADMIN - MULTIPLE IMAGES
// =====================================

exports.uploadSampleChapter = (req, res) => {

    const { class_level, subject, chapter } = req.body;

    if (!class_level || !subject || !chapter) {
        return res.status(400).json({
            success: false,
            message: "Class, subject and chapter are required"
        });
    }

    if (!["11", "12"].includes(class_level)) {
        return res.status(400).json({
            success: false,
            message: "Invalid class level"
        });
    }

    if (!["Physics", "Chemistry", "Biology"].includes(subject)) {
        return res.status(400).json({
            success: false,
            message: "Invalid subject"
        });
    }

    if (!req.files || req.files.length === 0) {
        return res.status(400).json({
            success: false,
            message: "Please select chapter images"
        });
    }

    const pages = req.files.map((file, index) => ({
        class_level,
        subject,
        chapter: chapter.trim(),
        page_number: index + 1,
        image_path: "/uploads/" + file.filename,
        is_active: true
    }));

    NotePackage.createSamplePages(pages, (err, result) => {

        if (err) {
            console.error("Upload sample chapter error:", err);

            return res.status(500).json({
                success: false,
                message: "Could not save sample chapter"
            });
        }

        res.status(201).json({
            success: true,
            message: "Sample chapter uploaded successfully",
            total_pages: result.rows.length,
            pages: result.rows
        });
    });
};
