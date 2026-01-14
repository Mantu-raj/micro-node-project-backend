const logger = require("../utils/logger");
const jwt = require("jsonwebtoken");

const validateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }
  const token = (authHeader.split(" ")[1]) || authHeader;
  if (!token) {
    logger.warn("No token provided in the authorization header");
    return res
      .status(401)
      .json({ success: false, message: "No token provided" });
  }
  console.log({ token });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log({decoded})
    req.user = decoded;
    next();
  } catch (err) {
    logger.warn("Invalid token: " + err.message);
    return res.status(401).json({ success: false, message: "Invalid token" });
  }
};

module.exports = { validateToken };
