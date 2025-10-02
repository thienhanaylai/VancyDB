// src/controllers/user.controller.js
import User from "../models/User.model.js";
import bcrypt from "bcrypt";

/**
 * @description Tạo người dùng mới (Đăng ký)
 */
export const createUser = async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // 1. Kiểm tra xem username đã tồn tại chưa
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: "Tên đăng nhập đã tồn tại." });
    }
    // 2. Mã hóa mật khẩu
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    // 3. Tạo người dùng mới với mật khẩu đã mã hóa
    const user = await User.create({
      username,
      password: hashedPassword,
      role,
    });

    // 4. Trả về thông tin người dùng (không bao gồm mật khẩu)
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json(userResponse);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @description Lấy danh sách tất cả người dùng
 */
export const getAllUsers = async (req, res) => {
  try {
    // Dùng .select('-password') để loại bỏ trường password khỏi kết quả
    const users = await User.find({}).select("-password");
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @description Lấy thông tin một người dùng theo ID
 */
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @description Cập nhật thông tin người dùng (ví dụ: role)
 */
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { password, ...updateData } = req.body;

    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @description Xóa người dùng
 */
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng." });
    }
    res.status(200).json({ message: "Người dùng đã được xóa thành công." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
