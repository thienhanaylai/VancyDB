import mongoose from "mongoose";
import { type } from "os";
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    images: { type: [String] },
    ingredient: { type: String },
    color: { type: String },
    smoothness: { type: String },
    taste: { type: String },
    moreInfo: { type: String },
    rate: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    prices: [
      {
        weight: {
          type: String,
          required: true,
        },
        price: {
          type: Number,
          required: true,
        },
      },
    ],
    discount: {
      type: Number,
      default: 0,
    },
    catalog: {
      type: [String],
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);

export default Product;
