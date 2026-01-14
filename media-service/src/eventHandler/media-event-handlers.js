const Media = require("../models/Media");
const { deletemediaFromCloudinary } = require("../utils/Cloudinary");
const logger = require("../utils/logger");

const handlepostDeleted = async (event) => {
  console.log(event, "eventwventevent");
  const { postId, mediaIds } = event;

  try {
    const mediaToDelete = await Media.find({ _id: { $in: mediaIds } });

    for (const media of mediaToDelete) {
      await deletemediaFromCloudinary(media.publicId);
      await Media.findByIdAndDelete(media._id);

      logger.info(
        `Deleted media ${media._id} associated with the deleted post ${postId}`
      );
    }
    logger.info(`Process deletion of media for post id ${postId}`);
  } catch (error) {
    logger.error(error, "error occur while media deletion");
  }
};
module.exports = {
  handlepostDeleted,
};
