const cloudinary = require("cloudinary").v2;
const logger = require("../utils/logger");
const looger = require("../utils/logger");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadToCloudinary = async (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: "auto" },
      (error, result) => {
        if (error) {
          looger.error("Error while uploading to Cloudinary: ", error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
    uploadStream.end(file.buffer);
  });
};

const deletemediaFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    logger.info("Media deleted from Cloudinary: ", publicId);
    return result;
  } catch (error) {
    logger.error("Error deleting media from Cloudinary: ", error);
    throw error;
  }
};

module.exports = {
  uploadToCloudinary,
  deletemediaFromCloudinary,
};
