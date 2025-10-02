import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Tên đăng nhập là bắt buộc"],
      unique: true, // Không cho phép username trùng lặp
      trim: true, // Tự động loại bỏ khoảng trắng ở đầu và cuối
      lowercase: true, // Tự động chuyển thành chữ thường
    },
    password: {
      type: String,
      required: [true, "Mật khẩu là bắt buộc"],
    },
    role: {
      type: String,
      enum: ["admin", "user"], // Chỉ cho phép các giá trị này
      default: "user", // Giá trị mặc định khi tạo mới
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export default User;
