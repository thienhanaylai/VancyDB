// src/routes/auth.routes.js
import express from "express";
import { loginUser, getMe } from "../controllers/Auth.controller.js";
import { protect } from "../middleware/Auth.middleware.js";

const router = express.Router();

router.post("/login", loginUser);
router.get("/me", protect, getMe);

export default router;
