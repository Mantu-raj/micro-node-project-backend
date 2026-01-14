require("dotenv").config();
const express = require("express");
const connectDB = require("./database/db");
const PORT = process.env.PORT || 3003;
const errorHandler = require("./middleware/errorHandler");
const mediaRoutes = require("./routes/media-routes");
const logger = require("./utils/logger");
const cors = require("cors");
const helmet = require("helmet");
const Redis = require("ioredis");
const { connectRabbitMQ, consumeEvent } = require("./utils/rabbitmq");
const { handlepostDeleted } = require("./eventHandler/media-event-handlers");

const app = express();

//db connection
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

app.use("/api/media", mediaRoutes);

//error handling middleware
app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();

    //consumer evenets from rabbitmq
    await consumeEvent("post.deleted", handlepostDeleted);

    app.listen(PORT, () => {
      logger.info(`Media Service is running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start server: ", error);
    process.exit(1);
  }
}

startServer();

// app.listen(PORT, () => {
//   logger.info(`Media Service is running on port ${PORT}`);
// });

//unhandled promise rejection
process.on("unhandledRejection", (reason, promise) => {
  logger.error(`Unhandled Rejection at ${promise} reason: ${reason}`);
});
