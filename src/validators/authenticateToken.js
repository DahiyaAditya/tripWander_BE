const jwt = require('jsonwebtoken')

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer')) {
        return res.status(401).json({
            success: false,
            message: 'Access token missing'
        });
    }

    const token = authHeader.split(' ')[1];
    try {
        console.log("??", token)
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log("<<<", decoded)
        req.user = decoded; // { userId: ... }
        next();
    } catch (error) {
        console.log("JWT verification error:", error.message);
        return res.status(401).json({
            success: false,
            message: 'Invalid or expired token'
        });
    }
}

module.exports = authenticateToken