const logger = require("../utils/logger");

const authenticateRequest = (req, res, next) => {
    const userId = req.headers['x-user-id'] || req.get && req.get('x-user-id');

    if(!userId) {
        logger.warn("Access attempt without user ID");
        return res.status(401).json({ success: false, message: "Authentication required ! please login to continue" });
    }
    req.user = { userId };
    next();
}

module.exports = {authenticateRequest};