const db = require("../config/database");

class Test {

    // Get All Tests
    static getAll(callback) {
        db.query(
            `SELECT *
             FROM tests
             ORDER BY id DESC`,
            callback
        );
    }


    // Get Test By ID
    static getById(id, callback) {
        db.query(
            `SELECT *
             FROM tests
             WHERE id = $1`,
            [id],
            callback
        );
    }


// Create Test
static create(data, callback) {

    db.query(

        `INSERT INTO tests
        (
            title,
            description,
            subject,
            chapter,
            topic,
            total_questions,
            duration_minutes,
            start_time,
            end_time,
            status
        )
        VALUES
        (
            $1,
            $2,
            $3,
            $4,
            $5,
            $6,
            $7,
            $8,
            $9,
            $10
        )
        RETURNING *`,

        [
            data.title,
            data.description || null,
            data.subject,
            data.chapter || null,
            data.topic || null,
            Number(data.total_questions),
            Number(data.duration_minutes),
            data.start_time || null,
            data.end_time || null,
            data.status || "draft"
        ],

        callback

    );

}

    
    // Update Test
    static update(id, data, callback) {
        db.query(
            `UPDATE tests
             SET
                title = $1,
                description = $2,
                subject = $3,
                chapter = $4,
                topic = $5,
                total_questions = $6,
                duration_minutes = $7,
                start_time = $8,
                end_time = $9,
                status = COALESCE($10, status)
             WHERE id = $11
             RETURNING *`,
            [
                data.title,
                data.description ?? null,
                data.subject,
                data.chapter ?? null,
                data.topic ?? null,
                Number(data.total_questions),
                Number(data.duration_minutes),
                data.start_time ?? null,
                data.end_time ?? null,
                data.status ?? null,
                id
            ],
            callback
        );
    }


    // Delete Test
    static delete(id, callback) {
        db.query(
            `DELETE FROM tests
             WHERE id = $1`,
            [id],
            callback
        );
    }


    // Count Tests
    static count(callback) {
        db.query(
            `SELECT COUNT(*) AS total
             FROM tests`,
            callback
        );
    }

    // Create table for questions written specifically for a test
    static initializeManualQuestionsTable() {
        return db.query(`
            CREATE TABLE IF NOT EXISTS test_manual_questions (
                id SERIAL PRIMARY KEY,
                test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
                question_order INTEGER NOT NULL,
                subject TEXT,
                chapter TEXT,
                topic TEXT,
                question TEXT NOT NULL,
                optiona TEXT NOT NULL,
                optionb TEXT NOT NULL,
                optionc TEXT NOT NULL,
                optiond TEXT NOT NULL,
                answer TEXT NOT NULL,
                explanation TEXT
            )
        `);
    }

    
    // Create table for submitted test answers
    static initializeTestAttemptAnswersTable() {
        return db.query(`
            CREATE TABLE IF NOT EXISTS test_attempt_answers (
                id SERIAL PRIMARY KEY,
                result_id INTEGER NOT NULL
                    REFERENCES results(id) ON DELETE CASCADE,
                test_id INTEGER NOT NULL,
                question_order INTEGER NOT NULL,
                question_source TEXT,
                source_question_id INTEGER,
                question TEXT NOT NULL,
                optiona TEXT,
                optionb TEXT,
                optionc TEXT,
                optiond TEXT,
                correct_answer TEXT NOT NULL,
                selected_answer TEXT,
                explanation TEXT,
                UNIQUE (result_id, question_order)
            )
        `);
    }


    // Add unattempted answers column to results
static initializeUnattemptedAnswersColumn() {
    return db.query(`
        ALTER TABLE results
        ADD COLUMN IF NOT EXISTS
        unattempted_answers INTEGER NOT NULL DEFAULT 0
    `);
}

    
    // Create table for official and practice test attempts
static initializeTestAttemptsTable() {
    return db.query(`
        CREATE TABLE IF NOT EXISTS test_attempts (
            id SERIAL PRIMARY KEY,
            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE CASCADE,
            test_id INTEGER NOT NULL
                REFERENCES tests(id) ON DELETE CASCADE,
            attempt_type TEXT NOT NULL
                CHECK (attempt_type IN ('official', 'practice')),
            status TEXT NOT NULL DEFAULT 'in_progress'
                CHECK (status IN ('in_progress', 'submitted', 'auto_submitted')),
            started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            expires_at TIMESTAMPTZ NOT NULL,
            submitted_at TIMESTAMPTZ,
            answers JSONB NOT NULL DEFAULT '{}'::jsonb,
questions_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
result_id INTEGER
                REFERENCES results(id) ON DELETE SET NULL
        )
        `).then(() => {
        return db.query(`
            ALTER TABLE test_attempts
            ADD COLUMN IF NOT EXISTS
            questions_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb
        `);
    }).then(() => {
        return db.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            unique_official_test_attempt
            ON test_attempts (student_id, test_id)
            WHERE attempt_type = 'official'
        `);
    });
}
    
    
    // =====================================
    // PAUSE & RESUME DATABASE SUPPORT
    // =====================================

    static initializePauseResumeColumns() {

        return db.query(`
            ALTER TABLE test_attempts

            ADD COLUMN IF NOT EXISTS
                current_question_index INTEGER NOT NULL DEFAULT 0,

            ADD COLUMN IF NOT EXISTS
                remaining_seconds INTEGER,

            ADD COLUMN IF NOT EXISTS
                paused_at TIMESTAMPTZ,

            ADD COLUMN IF NOT EXISTS
                official_deadline_answers JSONB
                NOT NULL DEFAULT '{}'::jsonb,

            ADD COLUMN IF NOT EXISTS
                official_deadline_saved_at TIMESTAMPTZ,

            ADD COLUMN IF NOT EXISTS
                official_result_id INTEGER
                REFERENCES results(id) ON DELETE SET NULL,

            ADD COLUMN IF NOT EXISTS
                final_result_id INTEGER
                REFERENCES results(id) ON DELETE SET NULL

        `).then(() => {

            return db.query(`
                ALTER TABLE test_attempts
                DROP CONSTRAINT IF EXISTS
                test_attempts_status_check
            `);

                }).then(() => {

            return db.query(`
                ALTER TABLE test_attempts
                ADD CONSTRAINT test_attempts_status_check
                CHECK (
                    status IN (
                        'in_progress',
                        'paused',
                        'submitted',
                        'auto_submitted',
                        'discarded'
                    )
                )
            `);

        }).then(() => {

            return db.query(`
                DROP INDEX IF EXISTS unique_official_test_attempt
            `);

        }).then(() => {

            return db.query(`
                CREATE UNIQUE INDEX unique_official_test_attempt
                ON test_attempts (student_id, test_id)
                WHERE attempt_type = 'official'
                AND status <> 'discarded'
            `);

        });

    }

}


module.exports = Test;
