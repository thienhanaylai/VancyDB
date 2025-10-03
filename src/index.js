import express from "express";
import mongoose from "mongoose";
import ProductRoutes from "./routes/Product.routes.js";
import UserRoutes from "./routes/User.routes.js";
import authRoutes from "./routes/Auth.routes.js";
import ImageRoutes from "./routes/Image.routes.js";

import cors from "cors";
// Khởi tạo ứng dụng Express
const app = express();
const port = process.env.PORT || 3000;
const corsOptions = {
  origin: "https://admin.nguyenlieuvancy.shop",
  optionsSuccessStatus: 200,
};
// Middleware để parse JSON body
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Để xử lý body có Content-Type là application/x-www-form-urlencoded

app.use("/api/product", ProductRoutes);
app.use("/api/user", UserRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/images", ImageRoutes);
// Kết nối tới MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("✅ Connected to MongoDB successfully!");
    // Chỉ khởi động server sau khi kết nối database thành công
    app.listen(port, () => {
      console.log(`🚀 Server is running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("❌ Error connecting to MongoDB:", error.message);
  });

app.get("/", (req, res) => {
  res.send("Hello World");
});
