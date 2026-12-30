// =====================================
// TEST CONTROLLER - PostgreSQL
// =====================================

const Test = require("../models/test");

const db = require("../config/database");

// =====================================
// PREPARE FIXED TEST QUESTIONS
// =====================================

async function createQuestionsSnapshot(testId) {

    const result = await db.query(
        `SELECT
            tq.id AS test_question_id,
            tq.mcq_id AS source_question_id,
            'bank' AS question_source,
            m.subject,
            m.chapter,
            m.topic,
            m.question,
            m.optiona,
            m.optionb,
            m.optionc,
            m.optiond,
            m.answer AS correct_answer,
            m.explanation
         FROM test_questions tq
         INNER JOIN mcqs m ON m.id = tq.mcq_id
         WHERE tq.test_id = $1

         UNION ALL

         SELECT
            tmq.id AS test_question_id,
            tmq.id AS source_question_id,
            'manual' AS question_source,
            tmq.subject,
            tmq.chapter,
            tmq.topic,
            tmq.question,
            tmq.optiona,
            tmq.optionb,
            tmq.optionc,
            tmq.optiond,
            tmq.answer AS correct_answer,
            tmq.explanation
         FROM test_manual_questions tmq
         WHERE tmq.test_id = $1`,
        [testId]
    );

    const questions = result.rows;

    // Randomize once when the attempt is created
    questions.sort(() => Math.random() - 0.5);

    return questions.map((question, index) => ({
        ...question,
        question_order: index + 1
    }));
}


// =====================================
// Get All Tests
// =====================================

exports.getAllTests = (req, res) => {

    Test.getAll((err, result) => {

        if (err) {

            console.error(
                "Get tests error:",
                err
            );

            return res.status(500).json({
                success: false,
                message: "Database error"
            });

        }

        return res.json({
            success: true,
            tests: result.rows
        });

    });

};


// =====================================
// Get Test By ID
// =====================================

exports.getTestById = (req, res) => {

    const { id } = req.params;

    Test.getById(id, (err, result) => {

        if (err) {

            console.error(
                "Get test error:",
                err
            );

            return res.status(500).json({
                success: false,
                message: "Database error"
            });

        }

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Test not found"
            });

        }

        return res.json({
            success: true,
            test: result.rows[0]
        });

    });

};


// =====================================
// Create Test
// =====================================

exports.createTest = (req, res) => {

    const {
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
    } = req.body;


    if (
        !title ||
        !subject ||
        !total_questions ||
        !duration_minutes
    ) {

        return res.status(400).json({
            success: false,
            message:
                "Title, subject, total questions and duration are required"
        });

    }


    Test.create(
        {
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
        },
        (err, result) => {

            if (err) {

                console.error(
                    "Create test error:",
                    err
                );

                return res.status(500).json({
                    success: false,
                    message: "Database error"
                });

            }

            return res.status(201).json({

                success: true,

                message:
                    "Online Test Created Successfully",

                test:
                    result.rows[0]

            });

        }
    );

};


// =====================================
// Update Test
// =====================================

exports.updateTest = (req, res) => {

    const { id } = req.params;

    const {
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
} = req.body;


    Test.update(
        id,
        {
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
        },
        (err, result) => {

            if (err) {

                console.error(
                    "Update test error:",
                    err
                );

                return res.status(500).json({
                    success: false,
                    message: "Database error"
                });

            }

            if (result.rows.length === 0) {

                return res.status(404).json({
                    success: false,
                    message: "Test not found"
                });

            }

            return res.json({

                success: true,

                message:
                    "Test Updated Successfully",

                test:
                    result.rows[0]

            });

        }
    );

};


// =====================================
// Delete Test
// =====================================

exports.deleteTest = (req, res) => {

    const { id } = req.params;

    Test.delete(
        id,
        (err, result) => {

            if (err) {

                console.error(
                    "Delete test error:",
                    err
                );

                return res.status(500).json({
                    success: false,
                    message: "Database error"
                });

            }

            if (result.rowCount === 0) {

                return res.status(404).json({
                    success: false,
                    message: "Test not found"
                });

            }

            return res.json({

                success: true,

                message:
                    "Test Deleted Successfully"

            });

        }
    );

};


// =====================================
// Start or Resume Test
// =====================================

exports.startTest = async (req, res) => {

    try {

        const testId = Number(req.params.id);
        const studentId = Number(req.body.student_id);

        if (
            !Number.isInteger(testId) || testId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid test or student ID."
            });
        }

        // Get test details
        const testResult = await db.query(
            "SELECT * FROM tests WHERE id = $1",
            [testId]
        );

        if (testResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Test not found."
            });
        }

        const test = testResult.rows[0];

        if (String(test.status).toLowerCase() !== "published") {
            return res.status(400).json({
                success: false,
                message: "This test is not available."
            });
        }

        if (!test.start_time || !test.end_time) {
            return res.status(400).json({
                success: false,
                message: "Test schedule is not configured."
            });
        }

        const now = new Date();
        const startTime = new Date(test.start_time);
        const endTime = new Date(test.end_time);

        if (now < startTime) {
            return res.status(400).json({
                success: false,
                message: "This test has not started yet."
            });
        }

        const isOfficial = now <= endTime;

        // Prepare safe attempt data for the student
        const prepareAttemptResponse = (attempt) => {

            const safeQuestions = (
                attempt.questions_snapshot || []
            ).map(question => {

                const {
                    correct_answer,
                    answer,
                    explanation,
                    ...safeQuestion
                } = question;

                return safeQuestion;
            });

            return {
                ...attempt,
                questions_snapshot: safeQuestions
            };

        };

        // Find existing official attempt
        const officialResult = await db.query(
            `SELECT *
             FROM test_attempts
             WHERE student_id = $1
             AND test_id = $2
             AND attempt_type = 'official'
             AND status <> 'discarded'
             LIMIT 1`,
            [studentId, testId]
        );

        let officialAttempt = officialResult.rows[0];

        if (officialAttempt) {

            // Automatically submit expired official attempt
            if (
                officialAttempt.status === "in_progress" &&
                new Date(officialAttempt.expires_at) <= now
            ) {

                await finalizeTestAttempt(
                    officialAttempt.id,
                    "auto_submitted"
                );

                const refreshed = await db.query(
                    `SELECT *
                     FROM test_attempts
                     WHERE id = $1`,
                    [officialAttempt.id]
                );

                officialAttempt = refreshed.rows[0];

            }

            // Resume unfinished official attempt
            if (
                officialAttempt.status === "in_progress"
            ) {

                return res.json({
                    success: true,
                    message: "Resuming your official attempt.",
                    attempt: prepareAttemptResponse(officialAttempt),
                    test,
                    attempt_type: "official"
                });

            }

            // Already submitted during official period
            if (
                isOfficial &&
                (
                    officialAttempt.status === "submitted" ||
                    officialAttempt.status === "auto_submitted"
                )
            ) {

                return res.status(409).json({
                    success: false,
                    message: "You have already submitted this test."
                });

            }

        }

        // Preserve paused official attempts after the deadline
if (
    officialAttempt &&
    officialAttempt.status === "paused"
) {

    return res.json({
        success: true,
        message: "You have an unfinished official test. Resume your saved attempt.",
        attempt: prepareAttemptResponse(officialAttempt),
        test,
        attempt_type: "official",
        is_paused: true
    });

}
        
        
        // After official end time, reuse existing practice attempt
        if (!isOfficial) {

            const practiceResult = await db.query(
                `SELECT *
                 FROM test_attempts
                 WHERE student_id = $1
                 AND test_id = $2
                 AND attempt_type = 'practice'
                 AND status IN ('in_progress', 'paused')
                 ORDER BY started_at DESC
                 LIMIT 1`,
                [studentId, testId]
            );

            if (practiceResult.rows.length > 0) {

                const practiceAttempt = practiceResult.rows[0];

                return res.json({
                    success: true,
                    message: practiceAttempt.status === "paused"
                        ? "Resuming your saved practice attempt."
                        : "Resuming practice attempt.",
                    attempt: prepareAttemptResponse(practiceAttempt),
                    test,
                    attempt_type: "practice",
                    is_paused: practiceAttempt.status === "paused"
                });

            }

        }


        // Create a fixed question snapshot
        const questions = await createQuestionsSnapshot(testId);

        if (!questions.length) {
            return res.status(400).json({
                success: false,
                message: "This test has no questions."
            });
        }

        const attemptType = isOfficial
            ? "official"
            : "practice";

        const insertResult = await db.query(
            `INSERT INTO test_attempts
            (
                student_id,
                test_id,
                attempt_type,
                expires_at,
                questions_snapshot
            )
            VALUES
            (
                $1,
                $2,
                $3,
                CASE
                    WHEN $3 = 'official'
                    THEN NOW() + ($4 * INTERVAL '1 minute')
                    ELSE 'infinity'::timestamptz
                END,
                $5::jsonb
            )
            RETURNING *`,
            [
                studentId,
                testId,
                attemptType,
                test.duration_minutes,
                JSON.stringify(questions)
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Test attempt created successfully.",
            attempt: prepareAttemptResponse(
                insertResult.rows[0]
            ),
            test,
            attempt_type: attemptType
        });

    } catch (err) {

        console.error("Start test error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "An official attempt already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to start test."
        });

    }

};


// =====================================
// PAUSE TEST ATTEMPT
// =====================================

exports.pauseTest = async (req, res) => {

    const client = await db.connect();

    try {

        const attemptId = Number(req.params.attemptId);
        const studentId = Number(req.body.student_id);
        const answers = req.body.answers;
        const questionIndex = Number(req.body.current_question_index);

        if (
            !Number.isInteger(attemptId) || attemptId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0 ||
            !answers ||
            typeof answers !== "object" ||
            Array.isArray(answers) ||
            !Number.isInteger(questionIndex) ||
            questionIndex < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid pause data."
            });
        }

        await client.query("BEGIN");

        const attemptResult = await client.query(
            `SELECT ta.*, t.end_time
             FROM test_attempts ta
             INNER JOIN tests t ON t.id = ta.test_id
             WHERE ta.id = $1
             AND ta.student_id = $2
             FOR UPDATE OF ta`,
            [attemptId, studentId]
        );

        if (!attemptResult.rows.length) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Test attempt not found."
            });
        }

        const attempt = attemptResult.rows[0];

        if (attempt.status !== "in_progress") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "This attempt is not active."
            });
        }

        const questions = attempt.questions_snapshot || [];

        if (
            !questions.length ||
            questionIndex >= questions.length
        ) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Invalid question position."
            });
        }

        const validKeys = new Set(
            questions.map(question =>
                `${question.question_source}:${question.test_question_id}`
            )
        );

        for (const key of Object.keys(answers)) {

            if (
                !validKeys.has(key) ||
                (
                    answers[key] !== null &&
                    typeof answers[key] !== "string"
                )
            ) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: "Invalid saved answers."
                });
            }
        }

        if (
            attempt.attempt_type === "official" &&
            new Date(attempt.expires_at) <= new Date()
        ) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "The test timer has expired."
            });
        }

        const updateResult = await client.query(
            `UPDATE test_attempts ta

             SET answers = $1::jsonb,
                 current_question_index = $2,
                 status = 'paused',
                 paused_at = NOW(),

                 remaining_seconds = CASE
                    WHEN ta.attempt_type = 'official'
                    THEN GREATEST(
                        0,
                        CEIL(
                            EXTRACT(
                                EPOCH FROM (
                                    ta.expires_at - NOW()
                                )
                            )
                        )::INTEGER
                    )
                    ELSE NULL
                 END,

                 official_deadline_answers = CASE
                    WHEN ta.attempt_type = 'official'
                    AND t.end_time IS NOT NULL
                    AND NOW() <= t.end_time
                    THEN $1::jsonb
                    ELSE ta.official_deadline_answers
                 END,

                 official_deadline_saved_at = CASE
                    WHEN ta.attempt_type = 'official'
                    AND t.end_time IS NOT NULL
                    AND NOW() <= t.end_time
                    THEN NOW()
                    ELSE ta.official_deadline_saved_at
                 END

             FROM tests t

             WHERE ta.id = $3
             AND ta.test_id = t.id

             RETURNING ta.id, ta.status,
                       ta.current_question_index,
                       ta.remaining_seconds`,
            [
                JSON.stringify(answers),
                questionIndex,
                attemptId
            ]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Test paused successfully.",
            attempt: updateResult.rows[0]
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Pause test error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to pause test."
        });

    } finally {

        client.release();

    }

};


// =====================================
// RESUME TEST ATTEMPT
// =====================================

exports.resumeTest = async (req, res) => {

    const client = await db.connect();

    try {

        const attemptId = Number(req.params.attemptId);
        const studentId = Number(req.body.student_id);

        if (
            !Number.isInteger(attemptId) || attemptId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid resume data."
            });
        }

        await client.query("BEGIN");

        const attemptResult = await client.query(
            `SELECT ta.*, t.end_time
             FROM test_attempts ta
             INNER JOIN tests t ON t.id = ta.test_id
             WHERE ta.id = $1
             AND ta.student_id = $2
             FOR UPDATE OF ta`,
            [attemptId, studentId]
        );

        if (!attemptResult.rows.length) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Test attempt not found."
            });
        }

        const attempt = attemptResult.rows[0];

        if (attempt.status !== "paused") {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "This attempt is not paused."
            });
        }

        if (
            attempt.attempt_type === "official" &&
            (
                attempt.remaining_seconds === null ||
                Number(attempt.remaining_seconds) <= 0
            )
        ) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                success: false,
                message: "No remaining test time is available."
            });
        }

        const updateResult = await client.query(
            `UPDATE test_attempts

             SET status = 'in_progress',
                 paused_at = NULL,

                 expires_at = CASE
                    WHEN attempt_type = 'official'
                    THEN NOW() +
                         (
                            remaining_seconds *
                            INTERVAL '1 second'
                         )
                    ELSE 'infinity'::timestamptz
                 END,

                 remaining_seconds = NULL

             WHERE id = $1
             AND student_id = $2
             AND status = 'paused'

             RETURNING *`,
            [attemptId, studentId]
        );

        const resumedAttempt = updateResult.rows[0];

        const safeQuestions = (
            resumedAttempt.questions_snapshot || []
        ).map(question => {

            const {
                correct_answer,
                answer,
                explanation,
                ...safeQuestion
            } = question;

            return safeQuestion;
        });

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Test resumed successfully.",
            attempt: {
                ...resumedAttempt,
                questions_snapshot: safeQuestions
            }
        });

    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Resume test error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to resume test."
        });

    } finally {

        client.release();

    }

};


// =====================================
// Schedule Test
// =====================================

exports.scheduleTest = (req, res) => {

    const { id } = req.params;

    const { start_time, end_time } = req.body;

    if (!start_time || !end_time) {

        return res.status(400).json({
            success: false,
            message: "Start time and end time are required"
        });

    }

    Test.update(
        id,
        {
            title: req.body.title,
            description: req.body.description,
            subject: req.body.subject,
            chapter: req.body.chapter,
            topic: req.body.topic,
            total_questions: req.body.total_questions,
            duration_minutes: req.body.duration_minutes,
            start_time,
            end_time
        },
        (err, result) => {

            if (err) {

                console.error(
                    "Schedule test error:",
                    err
                );

                return res.status(500).json({
                    success: false,
                    message: "Database error"
                });

            }

            if (result.rows.length === 0) {

                return res.status(404).json({
                    success: false,
                    message: "Test not found"
                });

            }

            return res.json({

                success: true,

                message:
                    "Test Scheduled Successfully",

                test:
                    result.rows[0]

            });

        }
    );

};


// =====================================
// Save Test Attempt Answers
// =====================================


exports.saveAttemptAnswers = async (req, res) => {

    try {

        const attemptId = Number(req.params.attemptId);
        const studentId = Number(req.body.student_id);
        const answers = req.body.answers;

        const questionIndex =
            req.body.current_question_index === undefined
                ? null
                : Number(req.body.current_question_index);

        if (
            !Number.isInteger(attemptId) || attemptId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0 ||
            !answers ||
            typeof answers !== "object" ||
            Array.isArray(answers) ||
            (
                questionIndex !== null &&
                (
                    !Number.isInteger(questionIndex) ||
                    questionIndex < 0
                )
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid answer data."
            });
        }

        // Get the active attempt and its fixed questions
        const attemptResult = await db.query(
            `SELECT questions_snapshot
             FROM test_attempts
             WHERE id = $1
             AND student_id = $2
             AND status = 'in_progress'
             AND (
                attempt_type = 'practice'
                OR expires_at > NOW()
             )`,
            [attemptId, studentId]
        );

        if (attemptResult.rows.length === 0) {
            return res.status(409).json({
                success: false,
                message: "Attempt has expired or is no longer active."
            });
        }

        const questions =
            attemptResult.rows[0].questions_snapshot || [];

        if (
            questionIndex !== null &&
            questionIndex >= questions.length
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid question position."
            });
        }

        // Validate answer keys and values
        const validKeys = new Set(
            questions.map(question =>
                `${question.question_source}:${question.test_question_id}`
            )
        );

        for (const key of Object.keys(answers)) {

            if (!validKeys.has(key)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid question in saved answers."
                });
            }

            if (
                answers[key] !== null &&
                typeof answers[key] !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid answer format."
                });
            }
        }

        // Save current answers and official deadline snapshot
        const result = await db.query(
            `UPDATE test_attempts ta

             SET answers = $1::jsonb,

                 current_question_index =
                    COALESCE($2, ta.current_question_index),

                 official_deadline_answers = CASE
                    WHEN ta.attempt_type = 'official'
                    AND NOW() <= t.end_time
                    THEN $1::jsonb
                    ELSE ta.official_deadline_answers
                 END,

                 official_deadline_saved_at = CASE
                    WHEN ta.attempt_type = 'official'
                    AND NOW() <= t.end_time
                    THEN NOW()
                    ELSE ta.official_deadline_saved_at
                 END

             FROM tests t

             WHERE ta.id = $3
             AND ta.student_id = $4
             AND ta.test_id = t.id
             AND ta.status = 'in_progress'
             AND (
                ta.attempt_type = 'practice'
                OR ta.expires_at > NOW()
             )

             RETURNING ta.id, ta.current_question_index`,
            [
                JSON.stringify(answers),
                questionIndex,
                attemptId,
                studentId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(409).json({
                success: false,
                message: "Attempt has expired or is no longer active."
            });
        }

        return res.json({
            success: true,
            message: "Answers saved successfully.",
            current_question_index:
                result.rows[0].current_question_index
        });

    } catch (error) {

        console.error("Save attempt answers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to save answers."
        });

    }

};


// =====================================
// CREATE IMMUTABLE OFFICIAL DEADLINE RESULT
// =====================================

async function finalizeOfficialDeadlineResult(attemptId) {

    const client = await db.connect();

    try {

        await client.query("BEGIN");

        // Lock the attempt to prevent duplicate official results
        const attemptResult = await client.query(
            `SELECT *
             FROM test_attempts
             WHERE id = $1
             AND attempt_type = 'official'
             FOR UPDATE`,
            [attemptId]
        );

        if (!attemptResult.rows.length) {
            await client.query("COMMIT");
            return null;
        }

        const attempt = attemptResult.rows[0];

        // Official result already created
        if (attempt.official_result_id) {
            await client.query("COMMIT");
            return attempt.official_result_id;
        }

        // Official deadline must have passed
        const testResult = await client.query(
            `SELECT *
             FROM tests
             WHERE id = $1
             AND end_time <= NOW()`,
            [attempt.test_id]
        );

        if (!testResult.rows.length) {
            await client.query("COMMIT");
            return null;
        }

        const test = testResult.rows[0];
        const questions = attempt.questions_snapshot || [];
        const answers = attempt.official_deadline_answers || {};

        if (!questions.length) {
            throw new Error("Official attempt has no saved questions.");
        }

        let correct = 0;
        let attempted = 0;

        const snapshots = questions.map((question, index) => {

            const key =
                `${question.question_source}:${question.test_question_id}`;

            const selected = answers[key];

            const selectedAnswer =
                selected == null || selected === ""
                    ? null
                    : String(selected).trim().toLowerCase();

            const correctAnswer =
                String(question.correct_answer).trim().toLowerCase();

            if (selectedAnswer !== null) {
                attempted++;
            }

            if (
                selectedAnswer !== null &&
                selectedAnswer === correctAnswer
            ) {
                correct++;
            }

            return {
                question,
                selectedAnswer,
                questionOrder: index + 1
            };
        });

        const total = questions.length;
        const wrong = attempted - correct;
        const unattempted = total - attempted;

        const percentage = Number(
            ((correct / total) * 100).toFixed(2)
        );

        // Create the official deadline result
        const resultInsert = await client.query(
            `INSERT INTO results
            (
                student_id,
                test_id,
                subject,
                chapter,
                topic,
                total_questions,
                correct_answers,
                wrong_answers,
                unattempted_answers,
                percentage,
                result_type
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'test')
            RETURNING id`,
            [
                attempt.student_id,
                attempt.test_id,
                test.subject,
                test.chapter,
                test.topic,
                total,
                correct,
                wrong,
                unattempted,
                percentage
            ]
        );

        const resultId = resultInsert.rows[0].id;

        // Save the official question review records
        for (const item of snapshots) {

            const q = item.question;

            await client.query(
                `INSERT INTO test_attempt_answers
                (
                    result_id,
                    test_id,
                    question_order,
                    question_source,
                    source_question_id,
                    question,
                    optiona,
                    optionb,
                    optionc,
                    optiond,
                    correct_answer,
                    selected_answer,
                    explanation
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
                [
                    resultId,
                    attempt.test_id,
                    item.questionOrder,
                    q.question_source,
                    q.source_question_id,
                    q.question,
                    q.optiona,
                    q.optionb,
                    q.optionc,
                    q.optiond,
                    q.correct_answer,
                    item.selectedAnswer,
                    q.explanation
                ]
            );
        }

        // Store the official result ID separately.
        // Do not change the attempt's status or final result.
        await client.query(
            `UPDATE test_attempts
             SET official_result_id = $1
             WHERE id = $2`,
            [resultId, attemptId]
        );

        await client.query("COMMIT");

        return resultId;

    } catch (error) {

        await client.query("ROLLBACK");
        throw error;

    } finally {

        client.release();

    }

}


// =====================================
// Process Expired Official Attempts
// =====================================

exports.processExpiredAttempts = async () => {

    try {

                // Generate official deadline results after each test ends
        const deadlineAttempts = await db.query(
            `SELECT ta.id
             FROM test_attempts ta
             INNER JOIN tests t ON t.id = ta.test_id
             WHERE ta.attempt_type = 'official'
             AND ta.official_result_id IS NULL
             AND t.end_time <= NOW()
             ORDER BY t.end_time ASC`
        );

        for (const attempt of deadlineAttempts.rows) {

            try {

                await finalizeOfficialDeadlineResult(
                    attempt.id
                );

                console.log(
                    `Official deadline result processed for attempt ${attempt.id}.`
                );

            } catch (error) {

                console.error(
                    `Official deadline result failed for attempt ${attempt.id}:`,
                    error
                );

            }

        }
        
        const result = await db.query(
            `SELECT id
             FROM test_attempts
             WHERE attempt_type = 'official'
             AND status = 'in_progress'
             AND expires_at <= NOW()
             ORDER BY expires_at ASC`
        );

        for (const attempt of result.rows) {

            try {

                await finalizeTestAttempt(
                    attempt.id,
                    "auto_submitted"
                );

                console.log(
                    `Attempt ${attempt.id} auto-submitted.`
                );

            } catch (error) {

                console.error(
                    `Auto-submit failed for attempt ${attempt.id}:`,
                    error
                );

            }

        }

    } catch (error) {

        console.error(
            "Expired attempts processing error:",
            error
        );

    }

};


// =====================================
// FINALIZE TEST ATTEMPT
// Handles manual and automatic submission
// =====================================

async function finalizeTestAttempt(attemptId, finalStatus = "submitted") {

    if (!["submitted", "auto_submitted"].includes(finalStatus)) {
        throw new Error("Invalid final attempt status");
    }

    const client = await db.connect();

    try {

        await client.query("BEGIN");

        // Lock attempt to prevent duplicate submissions
        const attemptResult = await client.query(
            `SELECT *
             FROM test_attempts
             WHERE id = $1
             FOR UPDATE`,
            [attemptId]
        );

        if (attemptResult.rows.length === 0) {
            throw new Error("Test attempt not found");
        }

        const attempt = attemptResult.rows[0];

        // Already submitted
        if (attempt.status !== "in_progress") {

            await client.query("COMMIT");

            return {
                alreadySubmitted: true,
                resultId: attempt.result_id
            };
        }

        const questions = attempt.questions_snapshot || [];
        const answers = attempt.answers || {};

        if (!questions.length) {
            throw new Error("Attempt has no saved questions");
        }

        const testResult = await client.query(
            `SELECT *
             FROM tests
             WHERE id = $1`,
            [attempt.test_id]
        );

        if (!testResult.rows.length) {
            throw new Error("Test not found");
        }

        const test = testResult.rows[0];

        let correct = 0;
        let attempted = 0;

        const snapshots = questions.map((question, index) => {

            const key =
                `${question.question_source}:${question.test_question_id}`;

            const selected = answers[key];

            const selectedAnswer =
                selected == null || selected === ""
                    ? null
                    : String(selected).trim().toLowerCase();

            const correctAnswer =
                String(question.correct_answer).trim().toLowerCase();

            if (selectedAnswer !== null) {
                attempted++;
            }

            if (
                selectedAnswer !== null &&
                selectedAnswer === correctAnswer
            ) {
                correct++;
            }

            return {
                question,
                selectedAnswer,
                questionOrder: index + 1
            };
        });

        const total = questions.length;
        const wrong = attempted - correct;
        const unattempted = total - attempted;

        const percentage = Number(
            ((correct / total) * 100).toFixed(2)
        );

        // Save result summary
        const resultInsert = await client.query(
            `INSERT INTO results
            (
                student_id,
                test_id,
                subject,
                chapter,
                topic,
                total_questions,
                correct_answers,
                wrong_answers,
                unattempted_answers,
                percentage,
                result_type
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'test')
            RETURNING id`,
            [
                attempt.student_id,
                attempt.test_id,
                test.subject,
                test.chapter,
                test.topic,
                total,
                correct,
                wrong,
                unattempted,
                percentage
            ]
        );

        const resultId = resultInsert.rows[0].id;

        // Save incorrectly answered bank MCQs to Wrong Questions
for (const item of snapshots) {

    const q = item.question;

    if (
        q.question_source === "bank" &&
        item.selectedAnswer !== null &&
        item.selectedAnswer !==
            String(q.correct_answer).trim().toLowerCase()
    ) {

        await client.query(
            `INSERT INTO wrong_questions
            (
                student_id,
                mcq_id,
                attempts,
                last_attempted
            )
            VALUES ($1, $2, 1, CURRENT_DATE)
            ON CONFLICT (student_id, mcq_id)
            DO UPDATE SET
                attempts = wrong_questions.attempts + 1,
                last_attempted = CURRENT_DATE`,
            [
                attempt.student_id,
                q.source_question_id
            ]
        );

    }

}
        
        // Save answers for review
        for (const item of snapshots) {

            const q = item.question;

            await client.query(
                `INSERT INTO test_attempt_answers
                (
                    result_id,
                    test_id,
                    question_order,
                    question_source,
                    source_question_id,
                    question,
                    optiona,
                    optionb,
                    optionc,
                    optiond,
                    correct_answer,
                    selected_answer,
                    explanation
                )
                VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
                [
                    resultId,
                    attempt.test_id,
                    item.questionOrder,
                    q.question_source,
                    q.source_question_id,
                    q.question,
                    q.optiona,
                    q.optionb,
                    q.optionc,
                    q.optiond,
                    q.correct_answer,
                    item.selectedAnswer,
                    q.explanation
                ]
            );
        }

        // Mark attempt as submitted and save its final result separately
await client.query(
    `UPDATE test_attempts
     SET status = $1,
         submitted_at = NOW(),
         result_id = $2,
         final_result_id = $2
     WHERE id = $3`,
    [finalStatus, resultId, attemptId]
);

        await client.query("COMMIT");

        return {
            alreadySubmitted: false,
            resultId,
            totalQuestions: total,
            correctAnswers: correct,
            wrongAnswers: wrong,
            unattemptedAnswers: unattempted,
            percentage,
            status: finalStatus
        };

    } catch (error) {

        await client.query("ROLLBACK");
        throw error;

    } finally {

        client.release();

    }

}


// =====================================
// Submit Saved Test Attempt
// =====================================

exports.submitAttempt = async (req, res) => {

    try {

        const attemptId = Number(req.params.attemptId);
        const studentId = Number(req.body.student_id);

        if (
            !Number.isInteger(attemptId) || attemptId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attempt submission data."
            });
        }

        // Verify that this attempt belongs to this student
        const attemptResult = await db.query(
            `SELECT id, student_id, attempt_type,
                    status, expires_at, result_id
             FROM test_attempts
             WHERE id = $1
             AND student_id = $2`,
            [attemptId, studentId]
        );

        if (attemptResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Test attempt not found."
            });
        }

        const attempt = attemptResult.rows[0];

        if (attempt.status !== "in_progress") {
            return res.json({
                success: true,
                message: "This attempt has already been submitted.",
                resultId: attempt.result_id
            });
        }

        // If the official timer has expired, mark as auto-submitted
        const isExpired =
            attempt.attempt_type === "official" &&
            new Date(attempt.expires_at) <= new Date();

        const finalStatus = isExpired
            ? "auto_submitted"
            : "submitted";

        const result = await finalizeTestAttempt(
            attemptId,
            finalStatus
        );

        return res.json({
            success: true,
            message: isExpired
                ? "Time expired. Test submitted automatically."
                : "Test submitted successfully.",
            ...result
        });

    } catch (error) {

        console.error("Submit attempt error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit test attempt."
        });

    }

};


// =====================================
// Submit Test
// Uses the saved test attempt
// =====================================

exports.submitTest = async (req, res) => {

    try {

        const testId = Number(req.params.id);
        const studentId = Number(req.body.student_id);
        const submittedAnswers = req.body.answers;

        if (
            !Number.isInteger(testId) || testId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0 ||
            !Array.isArray(submittedAnswers)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid test submission data."
            });
        }

        // Find the student's active attempt
        const attemptResult = await db.query(
            `SELECT *
             FROM test_attempts
             WHERE test_id = $1
             AND student_id = $2
             AND status = 'in_progress'
             ORDER BY started_at DESC
             LIMIT 1`,
            [testId, studentId]
        );

        if (attemptResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No active test attempt found."
            });
        }

        const attempt = attemptResult.rows[0];
        const questions = attempt.questions_snapshot || [];

        // Convert submitted answers into the saved-answer format
        const answerMap = {};

        for (const item of submittedAnswers) {

            if (
                !item ||
                !["bank", "manual"].includes(item.question_source) ||
                !Number.isInteger(Number(item.test_question_id))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid question submission."
                });
            }

            const key =
                `${item.question_source}:${item.test_question_id}`;

            if (
                !questions.some(question =>
                    `${question.question_source}:${question.test_question_id}` === key
                ) ||
                Object.prototype.hasOwnProperty.call(answerMap, key)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or duplicate question submission."
                });
            }

            answerMap[key] = item.selected_answer == null ||
                item.selected_answer === ""
                ? null
                : String(item.selected_answer).trim().toLowerCase();
        }

        if (Object.keys(answerMap).length !== questions.length) {
            return res.status(400).json({
                success: false,
                message: "Submitted answers do not match the test questions."
            });
        }

        // Save answers before finalization
        await db.query(
            `UPDATE test_attempts
             SET answers = $1::jsonb
             WHERE id = $2
             AND student_id = $3
             AND status = 'in_progress'`,
            [
                JSON.stringify(answerMap),
                attempt.id,
                studentId
            ]
        );

        const isExpired =
            attempt.attempt_type === "official" &&
            new Date(attempt.expires_at) <= new Date();

        const result = await finalizeTestAttempt(
            attempt.id,
            isExpired ? "auto_submitted" : "submitted"
        );

        return res.json({
            success: true,
            message: "Test submitted successfully.",
            ...result
        });

    } catch (error) {

        console.error("Test submission error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to submit test."
        });

    }

};


// =====================================
// Test History
// =====================================

exports.testHistory = async (req, res) => {

    const studentId = Number(req.params.studentId);

    if (
        !Number.isInteger(studentId) ||
        studentId <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid student ID"
        });
    }

    try {

        const result = await db.query(
            `SELECT
                r.id AS result_id,
                r.test_id,
                t.title AS test_title,
                r.total_questions,
                r.correct_answers,
                r.wrong_answers,
                r.unattempted_answers,
                r.percentage,
                ta.attempt_type,
                ta.status AS attempt_status,
                ta.started_at,
                ta.submitted_at
             FROM results r
             LEFT JOIN tests t
                ON t.id = r.test_id
             LEFT JOIN test_attempts ta
                ON ta.result_id = r.id
             WHERE r.student_id = $1
             AND r.result_type = 'test'
             ORDER BY r.id DESC`,
            [studentId]
        );

        return res.json({
            success: true,
            history: result.rows
        });

    } catch (error) {

        console.error("Test history error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load test history"
        });

    }
};


// =====================================
// ADMIN - GET OFFICIAL TEST REPORT
// =====================================

exports.getTestReport = async (req, res) => {

    const testId = Number(req.params.id);

    if (!Number.isInteger(testId) || testId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid test ID"
        });
    }

    try {

        // Get test information
        const testResult = await db.query(
            `SELECT
                id,
                title,
                total_questions,
                start_time,
                end_time
             FROM tests
             WHERE id = $1`,
            [testId]
        );

        if (testResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Test not found"
            });
        }

        const test = testResult.rows[0];

        // Report is available only after official end time
        if (
            !test.end_time ||
            new Date(test.end_time) > new Date()
        ) {
            return res.status(400).json({
                success: false,
                message: "Official test time has not ended yet."
            });
        }

        // Get every student, including absent students
        const result = await db.query(
            `SELECT
                s.id AS student_id,
                s.fullname AS student_name,
                s.username,
                ta.id AS attempt_id,
                ta.status AS attempt_status,
                ta.started_at,
                ta.submitted_at,
                r.id AS result_id,
                COALESCE(r.total_questions, $2) AS total_questions,
                COALESCE(r.correct_answers, 0) AS correct_answers,
                COALESCE(r.wrong_answers, 0) AS wrong_answers,
                COALESCE(
    r.unattempted_answers,
    CASE
        WHEN ta.id IS NULL THEN $2
        ELSE 0
    END
) AS unattempted_answers,
                COALESCE(r.percentage, 0) AS percentage,
                CASE
    WHEN ta.id IS NULL THEN 'Absent'
    WHEN ta.status = 'paused' THEN 'Paused'
    WHEN ta.status = 'in_progress' THEN 'In Progress'
    WHEN ta.status = 'auto_submitted' THEN 'Auto-submitted'
    WHEN ta.status = 'submitted' THEN 'Submitted'
    ELSE 'Unknown'
END AS report_status
             FROM students s
             LEFT JOIN test_attempts ta
                ON ta.student_id = s.id
                AND ta.test_id = $1
                AND ta.attempt_type = 'official'
             LEFT JOIN results r
    ON r.id = ta.official_result_id
             ORDER BY s.fullname ASC`,
            [testId, test.total_questions]
        );

        return res.json({
            success: true,
            test,
            total_students: result.rows.length,
            report: result.rows
        });

    } catch (error) {

        console.error("Admin test report error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to generate test report"
        });

    }
};


// =====================================
// Leaderboard - Official Attempts Only
// =====================================

exports.leaderboard = async (req, res) => {

    const testId = Number(req.params.id);

    if (!Number.isInteger(testId) || testId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid test ID"
        });
    }

    try {

        const result = await db.query(
            `SELECT
                s.id AS student_id,
                s.fullname AS student_name,
                r.percentage AS average_percentage,
                r.correct_answers,
                r.wrong_answers,
                r.unattempted_answers,
                r.total_questions,
                ta.status AS attempt_status
             FROM test_attempts ta
             INNER JOIN results r
    ON r.id = ta.official_result_id
             INNER JOIN students s
                ON s.id = ta.student_id
             WHERE ta.test_id = $1
             AND ta.attempt_type = 'official'
             AND r.result_type = 'test'
             ORDER BY r.percentage DESC,
                      s.fullname ASC`,
            [testId]
        );

        const leaderboard = result.rows.map((student, index) => ({
            rank: index + 1,
            student_id: student.student_id,
            student_name: student.student_name,
            average_percentage: Number(student.average_percentage),
            correct: Number(student.correct_answers),
            wrong: Number(student.wrong_answers),
            unattempted: Number(student.unattempted_answers),
            total_questions: Number(student.total_questions),
            status: student.attempt_status
        }));

        return res.json({
            success: true,
            total_students: leaderboard.length,
            leaderboard
        });

    } catch (error) {

        console.error("Leaderboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load leaderboard"
        });
    }
};


// =====================================
// Review Submitted Test
// =====================================

exports.getTestReview = async (req, res) => {
    const resultId = Number(req.params.resultId);
    const studentId = Number(req.params.studentId);

    if (
        !Number.isInteger(resultId) || resultId <= 0 ||
        !Number.isInteger(studentId) || studentId <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid result or student ID"
        });
    }

    try {
        // Confirm that this result belongs to this student
        const result = await db.query(
            `SELECT *
             FROM results
             WHERE id = $1
             AND student_id = $2
             AND result_type = 'test'`,
            [resultId, studentId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Test result not found"
            });
        }

        // Get saved questions and answers
        const answers = await db.query(
            `SELECT
                question_order,
                question_source,
                question,
                optiona,
                optionb,
                optionc,
                optiond,
                correct_answer,
                selected_answer,
                explanation
             FROM test_attempt_answers
             WHERE result_id = $1
             ORDER BY question_order ASC`,
            [resultId]
        );

        return res.json({
            success: true,
            result: result.rows[0],
            questions: answers.rows
        });

    } catch (error) {
        console.error("Test review error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load test review"
        });
    }
};


// =====================================
//  STUDENT - GET ALL PAUSED TESTS
// =====================================

exports.getPausedAttempts = async (req, res) => {

    const studentId = Number(req.params.studentId);

    if (!Number.isInteger(studentId) || studentId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid student ID."
        });
    }

    try {

        const result = await db.query(
            `SELECT DISTINCT ON (ta.test_id)
    ta.id AS attempt_id,
    ta.test_id,
    ta.attempt_type,
    ta.current_question_index,
    ta.remaining_seconds,
    ta.paused_at,
    t.title,
    t.subject,
    jsonb_array_length(ta.questions_snapshot) AS total_questions,
    (
        SELECT COUNT(*)
        FROM jsonb_each(ta.answers) AS a
        WHERE a.value IS NOT NULL
        AND a.value <> 'null'::jsonb
        AND a.value <> '""'::jsonb
    ) AS attempted_questions
FROM test_attempts ta
INNER JOIN tests t ON t.id = ta.test_id
WHERE ta.student_id = $1
AND ta.status = 'paused'
ORDER BY
    ta.test_id,
    ta.paused_at DESC NULLS LAST,
    ta.id DESC`,
[studentId]
        );

        return res.json({
            success: true,
            attempts: result.rows
        });

    } catch (error) {

        console.error("Get paused attempts error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load paused tests."
        });

    }
};


// =====================================
// DISCARD PAUSED TEST ATTEMPT
// =====================================

exports.discardPausedAttempt = async (req, res) => {

    try {

        const attemptId = Number(req.params.attemptId);
        const studentId = Number(req.body.student_id);

        if (
            !Number.isInteger(attemptId) || attemptId <= 0 ||
            !Number.isInteger(studentId) || studentId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attempt or student ID."
            });
        }

        const result = await db.query(
            `UPDATE test_attempts
             SET status = 'discarded'
             WHERE id = $1
             AND student_id = $2
             AND status = 'paused'
             RETURNING id`,
            [attemptId, studentId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Paused test attempt not found."
            });
        }

        return res.json({
            success: true,
            message: "Previous paused attempt discarded."
        });

    } catch (error) {

        console.error("Discard paused attempt error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to discard paused attempt."
        });

    }

};
