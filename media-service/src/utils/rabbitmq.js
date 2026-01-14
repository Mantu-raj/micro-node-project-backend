const amqbp = require("amqplib");
const logger = require("./logger");

let connection = null;
let channel = null;

const EXCHNAGE_NAME = "facebook_events";

async function connectRabbitMQ() {
  try {
    connection = await amqbp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    await channel.assertExchange(EXCHNAGE_NAME, "topic", { durable: true });
    logger.info("Connected to RabbitMQ successfully");
    return channel;
  } catch (error) {
    logger.error("Failed to connect to RabbitMQ", error);
  }
}

async function publishEvent(routingKey, message) {
  if (!channel) {
    channel = await connectRabbitMQ();
  }

  channel.publish(
    EXCHNAGE_NAME,
    routingKey,
    Buffer.from(JSON.stringify(message))
  );

  logger.info(`Event published to RabbitMQ with routing key: ${routingKey}`);
}

async function consumeEvent(routingKey, callback) {
  if (!channel) {
    channel = await connectRabbitMQ();
  }
  const q = await channel.assertQueue("", { exclusive: true });
  channel.bindQueue(q.queue, EXCHNAGE_NAME, routingKey);
  channel.consume(
    q.queue,
    (msg) => {
      if (msg.content) {
        const message = JSON.parse(msg.content.toString());
        callback(message);
        channel.ack(msg);
      }
    }
    // { noAck: true }
  );

  logger.info(`Consuming events from RabbitMQ with routing key: ${routingKey}`);
}

module.exports = {
  connectRabbitMQ,
  publishEvent,
  consumeEvent,
};
