// src/controllers/auth.controller.js
import User from "../models/User.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body;

    // 1. Tìm người dùng trong DB
    const user = await User.findOne({ username });
    if (!user) {
      return res
        .status(401)
        .json({ message: "Tên đăng nhập hoặc mật khẩu không đúng." });
    }

    // 2. So sánh mật khẩu người dùng nhập với mật khẩu đã hash trong DB
    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res
        .status(401)
        .json({ message: "Tên đăng nhập hoặc mật khẩu không đúng." });
    }

    // 3. Nếu mật khẩu đúng, tạo JWT
    const token = jwt.sign(
      { id: user._id, role: user.role }, // Payload: chứa thông tin bạn muốn lưu trong token
      process.env.JWT_SECRET, // Chuỗi bí mật
      { expiresIn: "30 days" } // Tùy chọn: token hết hạn sau 1 giờ
    );

    // 4. Trả token về cho client
    res.status(200).json({ token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @description Lấy thông tin của người dùng đang đăng nhập
 * @route GET /api/auth/me
 * @access Private
 */
export const getMe = async (req, res) => {
  // Middleware 'protect' đã xác thực token và gắn user vào req.user
  // Chúng ta chỉ cần trả về thông tin đó.
  res.status(200).json(req.user);
};
