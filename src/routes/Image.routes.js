import express from "express";
import {
  multerUpload,
  uploadImages,
  listImages,
  deleteImage,
} from "../controllers/Image.controller.js";

const router = express.Router();

// Route để upload một hoặc nhiều file vào một thư mục con mới
// Middleware `multerUpload` sẽ chạy trước để xử lý các file được gửi lên
router.post("/upload", multerUpload, uploadImages);

// Route để lấy danh sách các file trong một thư mục cụ thể bằng folderId
router.get("/folder/:folderId", listImages);

// Route để xóa một file cụ thể bằng fileId của nó
router.delete("/:fileId", deleteImage);

export default router;
