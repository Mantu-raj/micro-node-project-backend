const express = require("express");
const multer = require("multer");
const logger = require("../utils/logger");

const { uploadmedia, getUrlByMediaId,getAllMedia } = require("../controllers/media-controller");
const { authenticateRequest } = require("../middleware/authMiddleware");

const router = express.Router();

//configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("file");

router.post(
  "/upload",
  authenticateRequest,
  (req, res, next) => {
    upload(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        logger.error("Error during file upload: ", err);
        return res.status(400).json({
          success: false,
          message: "Multer error while uploading:",
          error: err.message,
          stack: err.stack,
        });
      } else if (err) {
        logger.error("Error during file upload: ", err);
        return res.status(400).json({
          success: false,
          message: "File upload error",
          error: err.message,
          stack: err.stack,
        });
      }
      if (!req.file) {
        logger.warn("No file provided in the upload request");
        return res
          .status(400)
          .json({ success: false, message: "No file provided" });
      }
      next();
    });
  },
  uploadmedia
);

router.get("/url/:mediaId", authenticateRequest, getUrlByMediaId);

router.get("/get", authenticateRequest, getAllMedia);

module.exports = router;
