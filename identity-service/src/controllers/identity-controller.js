const logger = require("../utils/logger");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const { validateregistration, validatelogin } = require("../utils/validation");
const generateToken = require("../utils/generateToken");

//user registration
const registerUser = async (req, res) => {
  logger.info("Register endpoint called");
  try {
    const { error } = validateregistration(req.body);
    if (error) {
      logger.warn(
        "Validation error during registration: " + error.details[0].message
      );
      return res
        .status(400)
        .json({ success: false, message: error.details[0].message });
    }

    const { username, email, password } = req.body;

    let user = await User.findOne({ $or: [{ username }, { email }] });
    if (user) {
      logger.warn(
        "User already exists with username or email: " + username + ", " + email
      );
      return res
        .status(400)
        .json({ success: false, message: "Username or email already exists" });
    }
    user = new User({ username, email, password });
    await user.save();
    logger.info("User registered successfully: " + username);

    const { accessToken, refreshToken } = await generateToken(user);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      accessToken,
      refreshToken,
    });
  } catch (error) {
    logger.error("Error during user registration: " + error.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during registration" });
  }
};

//user login
const loginUser = async (req, res) => {
  logger.info("Login endpoint called");
  try {
    const { error } = validatelogin(req.body);
    if (error) {
      logger.error(
        "Validation error during login: " + error.details[0].message
      );
      return res
        .status(400)
        .json({ success: false, message: error.details[0].message });
    }
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      logger.warn("Invalid email or password for email: " + email);
      return res
        .status(400)
        .json({ success: false, message: "Invalid email or password" });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      logger.warn("Invalid email or password for email: " + email);
      return res
        .status(400)
        .json({ success: false, message: "Invalid email or password" });
    }
    const { accessToken, refreshToken } = await generateToken(user);
    logger.info("User logged in successfully: " + email);
    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      accessToken,
      refreshToken,
      user: user._id,
    });
  } catch (error) {
    logger.error("Error during user login: " + error.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during login" });
  }
};
//refresh token
const refreshTokenUser = async (req, res) => {
  logger.info("Refresh token endpoint called");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("No refresh token provided");
      return res
        .status(400)
        .json({ success: false, message: "No refresh token provided" });
    }
    const storedToken = await RefreshToken.findOne({ token: refreshToken });
    if (!storedToken || storedToken.expiresAt < new Date()) {
      logger.warn("Invalid or expired refresh token");
      return res
        .status(400)
        .json({ success: false, message: "Invalid refresh token" });
    }
    const user = await User.findById(storedToken.user);
    if (!user) {
      logger.warn("User not found for the provided refresh token");
      return res
        .status(400)
        .json({ success: false, message: "Invalid refresh token" });
    }
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
      await generateToken(user);

    // Delete the old refresh token
    await RefreshToken.deleteOne({ token: storedToken._id });

    logger.info("New access and refresh tokens generated successfully");
    return res.status(200).json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    logger.error("Error during refresh token generation: " + error.message);
    return res
      .status(500)
      .json({
        success: false,
        message: "Server error during refresh token generation",
      });
  }
};

//user logout
const logoutUser = async (req, res) => {
  logger.info("Logout endpoint called");
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      logger.warn("No refresh token provided for logout");
      return res
        .status(400)
        .json({ success: false, message: "No refresh token provided" });
    }
    await RefreshToken.deleteOne({ token: refreshToken });
    logger.info("Refresh token deleted for logged");
    return res
      .status(200)
      .json({ success: true, message: "User logged out successfully" });
  } catch (error) {
    logger.error("Error during user logout: " + error.message);
    return res
      .status(500)
      .json({ success: false, message: "Server error during logout" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  refreshTokenUser,
  logoutUser,
};
