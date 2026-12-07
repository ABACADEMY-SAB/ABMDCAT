const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {

    const token = req.header("Authorization");

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Student token required"
        });
    }

    try {

        const verified = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (verified.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Student access only"
            });
        }

        req.student = verified;

        next();

    } catch (error) {

        return res.status(401).json({
            success: false,
            message: "Invalid or expired student token"
        });

    }
};

module.exports = auth;
