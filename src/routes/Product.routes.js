import express from "express";
import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/Product.controller.js";
import { multerUpload } from "../controllers/Image.controller.js";
const router = express.Router();
router.post("/", multerUpload, createProduct);
router.get("/", getProducts);
router.get("/:id", getProductById);
router.put("/:id", multerUpload, updateProduct);
router.delete("/:id", deleteProduct);

export default router;
