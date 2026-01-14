const { uploadToCloudinary } = require("../utils/Cloudinary");
const logger = require("../utils/logger");
const MediaModel = require("../models/Media");

const uploadmedia = async (req, res) => {
  logger.info("Upload media request received");
  try {
    if (!req.file) {
      logger.error(
        "No file provided in the request !Please provide a valid file."
      );
      return res
        .status(400)
        .json({ success: false, message: "No file provided" });
    }
    const { originalname, mimetype, buffer } = req.file;
    const userId = req.user.userId;
    logger.info(`Uploading file: ${originalname} for user: ${userId} `);
    logger.info("File uploaded successfully to Cloudinary");

    const cloudinaryUploadResult = await uploadToCloudinary(req.file);
    logger.info(
      "File uploaded successfully to Cloudinary: ",
      cloudinaryUploadResult.public_id
    );
    const newLyCreatedMedia = new MediaModel({
      publicId: cloudinaryUploadResult.public_id,
      originalName: originalname,
      mimeType: mimetype,
      url: cloudinaryUploadResult.secure_url,
      userId: userId,
    });
    // console.log({newLyCreatedMedia})
    await newLyCreatedMedia.save();
    return res.status(200).json({
      success: true,
      message: "File uploaded successfully",
      mediaId: newLyCreatedMedia._id,
      url: newLyCreatedMedia.url,
    });
  } catch (error) {
    logger.error("Error uploading media: ", error);
    return res
      .status(500)
      .json({ success: false, message: "Error uploading media" });
  }
};

const getUrlByMediaId = async (req, res) => {
  try {
    const mediaId = req.params.mediaId;
    const media = await MediaModel.findById(mediaId);
    if (!media) {
      logger.error(`Media not found for ID: ${mediaId}`);
      return res
        .status(404)
        .json({ success: false, message: "Media not found" });
    }
    return res.status(200).json({ success: true, url: media.url });
  } catch (error) {
    logger.error(`Error retrieving media URL for ID: ${mediaId} - `, error);
    return res
      .status(500)
      .json({ success: false, message: "Error getting url by media id" });
  }
};

const getAllMedia = async (req, res) => {
  try {
    const mediaList = await MediaModel.find({});
    return res.status(200).json({ success: true, media: mediaList });
  } catch (error) {
    logger.error("Error retrieving media list: ", error);
    return res
      .status(500)
      .json({ success: false, message: "Error retrieving media list" });
  }
};

module.exports = {
  uploadmedia,
  getUrlByMediaId,
  getAllMedia
};
