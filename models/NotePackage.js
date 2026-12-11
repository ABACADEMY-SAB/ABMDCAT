const db = require("../config/database");

class NotePackage {

    // ==============================
    // PACKAGES
    // ==============================

    static getAllPackages(callback) {
        db.query(
            "SELECT * FROM note_packages ORDER BY id DESC",
            callback
        );
    }

    static getPackageById(id, callback) {
        db.query(
            "SELECT * FROM note_packages WHERE id = $1",
            [id],
            callback
        );
    }

    static createPackage(data, callback) {
        db.query(
            `INSERT INTO note_packages
            (package_type, class_level, subject, title,
             description, price, cover_image, is_available)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
            RETURNING *`,
            [
                data.package_type,
                data.class_level,
                data.subject || null,
                data.title,
                data.description || "",
                data.price,
                data.cover_image || null,
                data.is_available !== false
            ],
            callback
        );
    }

    static updatePackage(id, data, callback) {
        db.query(
            `UPDATE note_packages
            SET package_type = $1,
                class_level = $2,
                subject = $3,
                title = $4,
                description = $5,
                price = $6,
                cover_image = $7,
                is_available = $8
            WHERE id = $9
            RETURNING *`,
            [
                data.package_type,
                data.class_level,
                data.subject || null,
                data.title,
                data.description || "",
                data.price,
                data.cover_image || null,
                data.is_available !== false,
                id
            ],
            callback
        );
    }

    static deletePackage(id, callback) {
        db.query(
            "DELETE FROM note_packages WHERE id = $1 RETURNING *",
            [id],
            callback
        );
    }

    // ==============================
    // SAMPLE PAGES
    // ==============================

    static getAllSamplePages(callback) {
        db.query(
            `SELECT * FROM note_sample_pages
             ORDER BY class_level, subject, chapter, page_number`,
            callback
        );
    }

    static getSamplePageById(id, callback) {
        db.query(
            "SELECT * FROM note_sample_pages WHERE id = $1",
            [id],
            callback
        );
    }

    static createSamplePage(data, callback) {
        db.query(
            `INSERT INTO note_sample_pages
            (class_level, subject, chapter, page_number, image_path, is_active)
            VALUES ($1,$2,$3,$4,$5,$6)
            RETURNING *`,
            [
                data.class_level,
                data.subject,
                data.chapter,
                data.page_number,
                data.image_path,
                data.is_active !== false
            ],
            callback
        );
    }

        // =====================================
    // BULK CREATE SAMPLE CHAPTER PAGES
    // =====================================

    static createSamplePages(pages, callback) {

        const values = [];
        const placeholders = [];

        pages.forEach((page, index) => {

            const offset = index * 6;

            placeholders.push(
                `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`
            );

            values.push(
                page.class_level,
                page.subject,
                page.chapter,
                page.page_number,
                page.image_path,
                page.is_active !== false
            );
        });

        db.query(
            `INSERT INTO note_sample_pages
            (class_level, subject, chapter, page_number, image_path, is_active)
            VALUES ${placeholders.join(", ")}
            RETURNING *`,
            values,
            callback
        );
    }
    
    static updateSamplePage(id, data, callback) {
        db.query(
            `UPDATE note_sample_pages
             SET class_level = $1,
                 subject = $2,
                 chapter = $3,
                 page_number = $4,
                 image_path = $5,
                 is_active = $6
             WHERE id = $7
             RETURNING *`,
            [
                data.class_level,
                data.subject,
                data.chapter,
                data.page_number,
                data.image_path,
                data.is_active !== false,
                id
            ],
            callback
        );
    }

    static deleteSamplePage(id, callback) {
        db.query(
            "DELETE FROM note_sample_pages WHERE id = $1 RETURNING *",
            [id],
            callback
        );
    }

}

module.exports = NotePackage;
