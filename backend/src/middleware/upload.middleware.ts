import multer from "multer";
import {
  IMAGE_MAX_MB,
  MEDIA_MAX_FILES,
  MESSAGES,
  VIDEO_MAX_MB,
} from "../constants/message";
import { NextFunction, Request, Response } from "express";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];

const uploadMedia = multer({
  storage: multer.memoryStorage(),
  // multer has only ONE size limit, so use the bigger one (video)
  limits: { fileSize: VIDEO_MAX_MB * 1024 * 1024, files: MEDIA_MAX_FILES },
  fileFilter: (req, file, cb) => {
    const ok =
      ALLOWED_IMAGE_TYPES.includes(file.mimetype) ||
      ALLOWED_VIDEO_TYPES.includes(file.mimetype);
    if (!ok) return cb(new Error(MESSAGES.UPLOAD.MEDIA_INVALID_TYPE));
    cb(null, true);
  },
}).array("media", MEDIA_MAX_FILES);

export function handleMediaUpload(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  uploadMedia(req, res, (err) => {
    if (err) {
      let message = err.message;
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE")
          message = MESSAGES.UPLOAD.MEDIA_TOO_LARGE;
        else if (err.code === "LIMIT_FILE_COUNT")
          message = MESSAGES.UPLOAD.TOO_MANY_FILES;
        else if (err.code === "LIMIT_UNEXPECTED_FILE")
          message = MESSAGES.UPLOAD.MEDIA_FIELD;
      }
      return res.status(400).json({ message });
    }

    // multer let every file up to 100 MB through; images must be ≤ 10 MB
    const files = (req.files as Express.Multer.File[]) ?? [];
    const imageTooBig = files.some(
      (f) =>
        f.mimetype.startsWith("image/") && f.size > IMAGE_MAX_MB * 1024 * 1024,
    );
    if (imageTooBig) {
      return res.status(400).json({ message: MESSAGES.UPLOAD.MEDIA_TOO_LARGE });
    }

    next();
  });
}

// ---------- single image (avatar) ----------
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: IMAGE_MAX_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(new Error(MESSAGES.UPLOAD.INVALID_TYPE));
    }
    cb(null, true);
  },
}).single("image");

export function handleImageUpload(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  uploadImage(req, res, (err) => {
    if (!err) return next();

    let message = err.message;
    if (err instanceof multer.MulterError) {
      message =
        err.code === "LIMIT_FILE_SIZE"
          ? MESSAGES.UPLOAD.TOO_LARGE
          : MESSAGES.UPLOAD.ONE_IMAGE;
    }

    res.status(400).json({ message });
  });
}
