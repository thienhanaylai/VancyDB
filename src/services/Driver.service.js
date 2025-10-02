import { google } from "googleapis";
import sharp from "sharp";
import { Readable } from "stream";
import "dotenv/config";
import path from "path";

// --- Cấu hình Google Drive Client ---
// (Bạn có thể giữ phần cấu hình auth ở đây hoặc truyền vào từ bên ngoài)
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;

const auth = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
auth.setCredentials({ refresh_token: REFRESH_TOKEN });

const drive = google.drive({ version: "v3", auth: auth });

/**
 * Hàm này xử lý logic tìm hoặc tạo thư mục và tải file lên.
 * Nó không phụ thuộc vào `req` và `res`.
 * @param {Array<File>} files - Mảng file từ multer.
 * @param {string} folderName - Tên thư mục sản phẩm.
 * @returns {Promise<Object>} - Trả về thông tin các file đã tải lên.
 */
export const findOrCreateFolderAndUpload = async (files, folderName) => {
  if (!files || files.length === 0) {
    throw new Error("No files provided for upload.");
  }
  if (!folderName) {
    throw new Error("Folder name is required.");
  }

  const parentFolderId = process.env.FOLDER_ID;
  let folderId;

  // 1. Tìm kiếm thư mục hiện có
  const query = `name='${folderName}' and '${parentFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const searchResult = await drive.files.list({
    q: query,
    fields: "files(id)",
    pageSize: 1,
  });

  // 2. Quyết định tạo mới hay dùng lại
  if (searchResult.data.files.length > 0) {
    folderId = searchResult.data.files[0].id;
  } else {
    const folderMetadata = {
      name: folderName,
      mimeType: "application/vnd.google-apps.folder",
      parents: [parentFolderId],
    };
    const folder = await drive.files.create({
      resource: folderMetadata,
      fields: "id",
      supportsAllDrives: true,
    });
    folderId = folder.data.id;
  }

  // 3. Tải file lên
  const uploadPromises = files.map(async (file) => {
    const optimizedBuffer = await sharp(file.buffer)
      .jpeg({ quality: 80 })
      .toBuffer();
    const response = await drive.files.create({
      requestBody: {
        name: `optimized-${file.originalname.split(".")[0]}.jpeg`,
        mimeType: "image/jpeg",
        parents: [folderId],
      },
      media: {
        mimeType: "image/jpeg",
        body: Readable.from(optimizedBuffer),
      },
      fields: "id, webViewLink, webContentLink",
      supportsAllDrives: true,
    });

    await drive.permissions.create({
      fileId: response.data.id,
      requestBody: { role: "reader", type: "anyone" },
    });

    return response.data;
  });

  const results = await Promise.all(uploadPromises);

  return {
    folderId: folderId,
    files: results,
  };
};
