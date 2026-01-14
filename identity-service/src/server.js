require("dotenv").config();
const express = require("express");
const connectDB = require("./database/db");
const identityRoutes = require("./routes/identity-route");
const logger = require("./utils/logger");
const PORT = process.env.PORT || 3000;
const helmet = require("helmet");
const cors = require("cors");
const { RateLimiterRedis } = require("rate-limiter-flexible");
const { rateLimit } = require("express-rate-limit");
const Redis = require("ioredis");
const { RedisStore } = require("rate-limit-redis");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Connect to MongoDB
connectDB();

// Initialize Redis client
const redisClient = new Redis(process.env.REDIS_URL);

//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Received ${req.method} request to ${req.url}`);
  logger.info("Request Body: ", req.body);
  next();
});

//DDOS Protection and Rate Limiting
const rateLimiter = new RateLimiterRedis({
  storeClient: redisClient,
  keyPrefix: "middleware",
  points: 10, // Number of points
  duration: 1, // Per second(s)
});

app.use((req, res, next) => {
  rateLimiter
    .consume(req.ip)
    .then(() => {
      next();
    })
    .catch(() => {
      logger.warn("Rate limit exceeded for IP: " + req.ip);
      res.status(429).json({ success: false, message: "Too Many Requests" });
    });
});

//ip base rate limiting for sensitive endpoints
const sensitiveEndPointRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 100 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn("Sensitive endpoint rate limit exceeded for IP: " + req.ip);
    res.status(429).json({ success: false, message: "Too Many Requests" });
  },
  store: new RedisStore({
    sendCommand: (...args) => redisClient.call(...args),
  }),
});

// Apply sensitive endpoint rate limiter to specific routes
app.use("/api/auth/register", sensitiveEndPointRateLimiter);

// Routes
app.use("/api/auth", identityRoutes);

//error handling middleware
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`Identity Service running on port ${PORT}`);
  //   console.log(`Identity Service running on port ${PORT}`);
});

//unhandled promise rejection
process.on("unhandledRejection", (reason, promise) => {
  logger.error(`Unhandled Rejection at ${promise} reason: ${reason}`);
  // console.error(`Unhandled Rejection: ${err.message}`);
  // // Close server & exit process
  // server.close(() => process.exit(1));
});
