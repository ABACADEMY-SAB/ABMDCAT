
// =====================================
// NOTIFICATION MODEL - PostgreSQL
// =====================================

const db = require("../config/database");

class Notification {

    // =====================================
    // GET ALL NOTIFICATIONS (ADMIN)
    // =====================================

    static getAll(callback) {

        db.query(
            `SELECT *
             FROM notifications
             ORDER BY id DESC`,
            callback
        );

    }


    // =====================================
    // GET NOTIFICATION BY ID
    // =====================================

    static getById(id, callback) {

        db.query(
            `SELECT *
             FROM notifications
             WHERE id = $1`,
            [id],
            callback
        );

    }


    // =====================================
    // GET STUDENT NOTIFICATIONS
    // INDIVIDUAL READ STATUS
    // =====================================

    static getByStudentId(studentId, callback) {

        db.query(
            `SELECT
                n.id,
                n.title,
                n.message,
                n.notification_type,
                n.student_id,
                CASE
                    WHEN nr.student_id IS NOT NULL THEN true
                    WHEN n.student_id = $1 AND n.is_read = true THEN true
                    ELSE false
                END AS is_read,
                n.created_at
             FROM notifications n
             LEFT JOIN notification_reads nr
                ON nr.notification_id = n.id
                AND nr.student_id = $1
             WHERE n.student_id = $1
                OR n.student_id IS NULL
             ORDER BY n.id DESC`,
            [studentId],
            callback
        );

    }


    // =====================================
    // CREATE NOTIFICATION
    // =====================================

    static create(data, callback) {

        db.query(
            `INSERT INTO notifications
            (
                title,
                message,
                notification_type,
                student_id,
                is_read
            )
            VALUES ($1, $2, $3, $4, false)
            RETURNING *`,
            [
                data.title,
                data.message,
                data.notification_type,
                data.student_id
            ],
            callback
        );

    }


    // =====================================
    // MARK ONE NOTIFICATION AS READ
    // =====================================

    static markAsRead(studentId, id, callback) {

        db.query(
            `WITH eligible AS (

                SELECT id
                FROM notifications
                WHERE id = $2
                AND (
                    student_id = $1
                    OR student_id IS NULL
                )

            ),

            marked AS (

                INSERT INTO notification_reads
                (
                    notification_id,
                    student_id
                )
                SELECT id, $1
                FROM eligible

                ON CONFLICT
                (notification_id, student_id)
                DO NOTHING

                RETURNING notification_id

            )

            SELECT
                n.id,
                n.title,
                n.message,
                n.notification_type,
                n.student_id,
                true AS is_read,
                n.created_at

            FROM notifications n

            INNER JOIN eligible e
                ON e.id = n.id`,
            [studentId, id],
            callback
        );

    }


    // =====================================
    // MARK ALL STUDENT NOTIFICATIONS READ
    // =====================================

    static markAllAsRead(studentId, callback) {

        db.query(
            `INSERT INTO notification_reads
            (
                notification_id,
                student_id
            )

            SELECT
                n.id,
                $1

            FROM notifications n

            WHERE (
                n.student_id = $1
                OR n.student_id IS NULL
            )

            AND NOT (
                n.student_id = $1
                AND n.is_read = true
            )

            ON CONFLICT
            (notification_id, student_id)
            DO NOTHING

            RETURNING notification_id`,
            [studentId],
            callback
        );

    }


    // =====================================
    // DELETE NOTIFICATION
    // =====================================

    static delete(id, callback) {

        db.query(
            `DELETE FROM notifications
             WHERE id = $1`,
            [id],
            callback
        );

    }


    // =====================================
    // UNREAD COUNT
    // =====================================

    static unreadCount(studentId, callback) {

        db.query(
            `SELECT COUNT(*) AS total

             FROM notifications n

             WHERE (
                n.student_id = $1
                OR n.student_id IS NULL
             )

             AND NOT (
                n.student_id = $1
                AND n.is_read = true
             )

             AND NOT EXISTS (

                SELECT 1

                FROM notification_reads nr

                WHERE nr.notification_id = n.id
                AND nr.student_id = $1

             )`,
            [studentId],
            callback
        );

    }

}

module.exports = Notification;
