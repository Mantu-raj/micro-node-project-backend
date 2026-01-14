const Search = require("../models/Search");
const logger = require("../utils/logger");

const handlepostCreated = async (event) => {
  console.log(event, "eventwventevent");
  const { postId, userId, content, createdAt } = event;

  try {
    const newSearchPost = new Search({
      postId: postId,
      userId: userId,
      content: content,
      createdAt: createdAt,
    });

    await newSearchPost.save();
    logger.info(
      `Search post Created :  ${postId}  ${newSearchPost._id.toString()}`
    );
  } catch (error) {
    logger.error(error, "error occur while post create event");
  }
};

async function handlePostDeleted(event) {
  try {
    await Search.findOneAndDelete({ postId: event.postId });
    logger.info(`Search post deleted :  ${event.postId})}`);
  } catch (error) {
    logger.error(error, "error occur while post delete event");
  }
}
module.exports = {
  handlepostCreated,
  handlePostDeleted,
};
