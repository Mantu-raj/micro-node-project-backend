require("dotenv").config();
const express = require("express");
const Redis = require("ioredis");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./database/db");
const errorHandler = require("./middleware/errorHandler");
const logger = require("./utils/logger");
const { connectRabbitMQ } = require("./utils/rabbitmq");
const PORT = process.env.PORT || 3004;
const app = express();
const searchRoutes = require("./routes/search-routes");
const { consumeEvent } = require("./utils/rabbitmq");
const { handlepostCreated, handlePostDeleted } = require("./eventHandler/search-event-handlers");

//db connection
connectDB();

//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  logger.info(`Received ${req.method} request to ${req.url}`);
  logger.info("Request Body: ", req.body);
  next();
});

//radish cashing
app.use("/api/search", searchRoutes);


app.use(errorHandler);

async function startServer() {
  try {
    await connectRabbitMQ();

    //consume the event / subscribe to the events
    await consumeEvent('post.created',handlepostCreated)

    //post deleted
    await consumeEvent('post.deleted',handlePostDeleted)

    app.listen(PORT, () => {
      logger.info(`Post Service is running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start serach service server: ", error);
    process.exit(1);
  }
}

startServer();

//unhandled promise rejection
process.on("unhandledRejection", (reason, promise) => {
  logger.error(`Unhandled Rejection at ${promise} reason: ${reason}`);
});
