import express from "express";
import { generateUploadUrl, generateDownloadUrl, deleteS3File } from "../controllers/S3FileAccessController.js";
import { userDownloadLimiter, orgDownloadLimiter, userUploadLimiter, orgUploadLimiter } from "../middlewares/rateLimiter.js";
import { requireAuthAndOrg } from "../middlewares/authGuard.js";

const router = express.Router();


// Route: POST /api/S3FileAccess/upload-url
router.post("/upload-url", requireAuthAndOrg, userUploadLimiter, orgUploadLimiter, generateUploadUrl);

// Route: POST /api/S3FileAccess/download-url
router.post("/download-url", requireAuthAndOrg, userDownloadLimiter, orgDownloadLimiter, generateDownloadUrl);

// Route: POST /api/S3FileAccess/delete-file
router.post("/delete-file", deleteS3File);

export default router;
