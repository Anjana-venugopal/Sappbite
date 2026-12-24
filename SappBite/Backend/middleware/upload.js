
const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs = require("fs");
const FileType = require("file-type");

const uploadDirectory = path.join(__dirname, "../uploads");

const allowedTypes = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"]
};

// Store temporarily on disk before validating the file signature
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${crypto.randomUUID()}${extension}`;

    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const validExtensions = allowedTypes[file.mimetype];

  if (!validExtensions || !validExtensions.includes(extension)) {
    return cb(new Error("Only JPEG, PNG and WebP images are allowed"));
  }

  cb(null, true);
};

const multerUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

// Verify the actual file signature
const validateImage = async (req, res, next) => {
  if (!req.file) {
    return next();
  }

  try {
    const detectedType = await FileType.fromFile(req.file.path);

    const extension = path.extname(req.file.originalname).toLowerCase();

    const validExtensions = detectedType
      ? allowedTypes[detectedType.mime]
      : null;

    const isValid =
      detectedType &&
      detectedType.mime === req.file.mimetype &&
      validExtensions &&
      validExtensions.includes(extension);

    if (!isValid) {
      await fs.promises.unlink(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Uploaded file content is not a valid JPEG, PNG or WebP image"
      });
    }

    next();
  } catch (error) {
    if (req.file) {
      await fs.promises.unlink(req.file.path).catch(() => {});
    }

    console.error("Image validation error:", error.message);

    return res.status(400).json({
      success: false,
      message: "Unable to validate uploaded image"
    });
  }
};

// Preserve the existing upload.single("image") route interface
const upload = {
  single: (fieldName) => {
    return (req, res, next) => {
      multerUpload.single(fieldName)(req, res, (error) => {
        if (error) {
          return next(error);
        }

        validateImage(req, res, next);
      });
    };
  }
};

module.exports = upload;
