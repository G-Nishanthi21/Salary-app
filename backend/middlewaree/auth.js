
const jwt = require("jsonwebtoken");

function auth(req, res, next) {

    const token = req.headers.authorization;

    if (!token) {

        return res.status(401).json({
            message: "Please login first"
        });

    }

    const tokenParts = token.split(" ");

    if (tokenParts.length !== 2 || tokenParts[0] !== "Bearer") {

        return res.status(401).json({
            message: "Invalid token format"
        });

    }

    try {

        const decoded = jwt.verify(
            tokenParts[1],
            process.env.JWT_SECRET
        );

        req.userId = decoded.userId;

        next();

    } catch (error) {

        res.status(401).json({
            message: "Invalid or expired token"
        });

    }

}

module.exports = auth;
