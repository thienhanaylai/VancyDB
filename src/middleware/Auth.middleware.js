// src/middleware/auth.middleware.js
import jwt from "jsonwebtoken";
import User from "../models/User.model.js";

// Middleware 1: Xác thực người dùng (Authentication)
export const protect = async (req, res, next) => {
  let token;
  // 1. Lấy token từ header và kiểm tra
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      // 2. Xác thực token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 3. Lấy thông tin người dùng từ token (trừ mật khẩu) và gán vào req
      // Để các route phía sau có thể sử dụng
      req.user = await User.findById(decoded.id).select("-password");

      next(); // Chuyển sang middleware tiếp theo (nếu có) hoặc controller
    } catch (error) {
      console.error(error);
      res
        .status(401)
        .json({ message: "Không có quyền truy cập, token không hợp lệ." });
    }
  }

  if (!token) {
    res
      .status(401)
      .json({ message: "Không có quyền truy cập, không tìm thấy token." });
  }
};

// Middleware 2: Phân quyền người dùng (Authorization)
export const authorize = (...roles) => {
  return (req, res, next) => {
    // roles là một mảng, ví dụ: ['admin'] hoặc ['admin', 'moderator']
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Người dùng với vai trò ${req.user.role} không có quyền thực hiện hành động này.`,
      });
    }
    next();
  };
};
