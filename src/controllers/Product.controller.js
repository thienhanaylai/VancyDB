import Product from "../models/Product.model.js";
import cloudinary from "cloudinary";
import "dotenv/config";
import sharp from "sharp";

// --- Cấu hình Cloudinary ---
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Hàm trợ giúp để upload file buffer lên Cloudinary
 * @param {Buffer} fileBuffer - Buffer của file ảnh
 * @param {string} folderName - Tên thư mục trên Cloudinary
 * @returns {Promise<object>} - Kết quả từ Cloudinary
 */
const uploadToCloudinary = (fileBuffer, folderName) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.v2.uploader.upload_stream(
      {
        folder: folderName,
        transformation: [
          { quality: "auto:good" }, // Tự động chọn chất lượng tốt
          { fetch_format: "auto" }, // Tự động chuyển sang định dạng tối ưu (như WebP, AVIF)
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    uploadStream.end(fileBuffer);
  });
};

// CREATE
export const createProduct = async (req, res) => {
  try {
    const files = req.files;
    const productData = req.body; // Lấy dữ liệu sản phẩm từ body

    if (!files || files.length === 0) {
      return res
        .status(400)
        .json({ message: "Vui lòng cung cấp ít nhất một hình ảnh." });
    }

    // TẠO ĐƯỜNG DẪN THƯ MỤC LỒNG NHAU
    // Ví dụ: "products/matcha-test"
    const folderPath = `products/${productData.name
      .toLowerCase()
      .split(" ")
      .join("-")}`;

    const uploadPromises = files.map(async (file) => {
      const optimizedBuffer = await sharp(file.buffer)
        .jpeg({ quality: 80 })
        .toBuffer();

      // GỬI LÊN VỚI ĐƯỜNG DẪN THƯ MỤC MỚI
      return uploadToCloudinary(optimizedBuffer, folderPath);
    });

    const uploadResults = await Promise.all(uploadPromises);

    // Phần còn lại của hàm không thay đổi
    const imageObjects = uploadResults.map((result) => result.secure_url);

    const finalProductData = {
      ...productData,
      images: imageObjects,
    };

    const product = await Product.create(finalProductData);
    res.status(201).json(product);
  } catch (error) {
    console.error("Lỗi khi tạo sản phẩm:", error);
    res
      .status(500)
      .json({ message: "Không thể tạo sản phẩm", error: error.message });
  }
};

// READ ALL (Không thay đổi)
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({});
    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Không tìm thấy sản phẩm" });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const generateFolderPath = (productName) => {
  return `products/${productName.toLowerCase().split(" ").join("-")}`;
};

// UPDATE
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const productData = req.body;
    const files = req.files;
    // 1. Tìm sản phẩm hiện tại trong DB
    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Nếu có file mới được tải lên, ta sẽ xử lý việc thay thế ảnh
    if (files && files.length > 0) {
      const oldFolderPath = generateFolderPath(existingProduct.name);

      // 3. Xóa tất cả các ảnh trong thư mục CŨ đó trên Cloudinary
      await cloudinary.v2.api.delete_resources_by_prefix(oldFolderPath);
      // (Tùy chọn) Xóa luôn thư mục rỗng cũ
      await cloudinary.v2.api.delete_folder(oldFolderPath);

      // 4. Xác định đường dẫn thư mục MỚI (nếu tên sản phẩm thay đổi)
      const newFolderPath = generateFolderPath(productData.name);
      // 4. Tải các ảnh mới lên thư mục đó
      const uploadPromises = files.map(async (file) => {
        const optimizedBuffer = await sharp(file.buffer) // <-- Thêm lại bước nén ảnh
          .jpeg({ quality: 80 })
          .toBuffer();
        return uploadToCloudinary(optimizedBuffer, newFolderPath);
      });
      const uploadResults = await Promise.all(uploadPromises);

      // 5. Chuẩn bị dữ liệu ảnh mới để cập nhật vào DB
      const imageObjects = uploadResults.map((result) => result.secure_url);
      productData.images = imageObjects;
    }

    // 6. Cập nhật sản phẩm trong DB với dữ liệu mới
    const updatedProduct = await Product.findByIdAndUpdate(id, productData, {
      new: true,
    });

    res.status(200).json(updatedProduct);
  } catch (error) {
    console.error("Lỗi khi cập nhật sản phẩm:", error);
    res
      .status(500)
      .json({ message: "Không thể cập nhật sản phẩm", error: error.message });
  }
};

// DELETE
export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Tìm sản phẩm trong DB để lấy thông tin (đặc biệt là tên)
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // 2. Tạo đường dẫn thư mục trên Cloudinary từ tên sản phẩm
    // **QUAN TRỌNG**: Logic này phải giống hệt với logic bạn dùng khi tạo sản phẩm
    const folderPath = `products/${product.name
      .toLowerCase()
      .split(" ")
      .join("-")}`;

    // 3. Xóa tất cả các file trong thư mục đó bằng prefix
    // Prefix chính là đường dẫn thư mục
    await cloudinary.v2.api.delete_resources_by_prefix(folderPath);

    // 4. Xóa thư mục rỗng (sau khi đã xóa hết file)
    await cloudinary.v2.api.delete_folder(folderPath);

    // 5. Xóa sản phẩm khỏi database
    await Product.findByIdAndDelete(id);

    res.status(200).json({
      message: "Product and associated images/folder deleted successfully",
    });
  } catch (error) {
    console.error("Lỗi khi xóa sản phẩm:", error);
    res
      .status(500)
      .json({ message: "Không thể xóa sản phẩm", error: error.message });
  }
};
