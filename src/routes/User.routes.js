import express from "express";
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../controllers/User.controller.js";

const router = express.Router();

router.get("/", getAllUsers);
router.delete("/:id", deleteUser);
router.patch("/:id", updateUser); // Cập nhật user
router.get("/:id", getUserById); // Lấy 1 user theo ID

// Định nghĩa các endpoint
router.post("/", createUser); // Tạo user mới

export default router;
