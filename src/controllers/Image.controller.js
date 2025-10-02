import { google } from "googleapis";
import multer from "multer";
import sharp from "sharp";
import { Readable } from "stream";
import "dotenv/config";
import path from "path";

// const KEYFILEPATH = path.join(process.cwd(), "vancyimagedb.json");
// const SCOPES = ["https://www.googleapis.com/auth/drive"];

// const auth = new google.auth.GoogleAuth({
//   keyFile: KEYFILEPATH,
//   scopes: SCOPES,
// });
// // --- Cấu hình Google Drive Client ---
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;

const auth = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);
auth.setCredentials({ refresh_token: REFRESH_TOKEN });

const drive = google.drive({ version: "v3", auth: auth });

// --- Cấu hình Multer để xử lý file trong bộ nhớ ---
const storage = multer.memoryStorage();
export const multerUpload = multer({ storage: storage }).array("images", 10);

/**
 * @description Tải file lên, tạo thư mục con trên Drive, tối ưu ảnh
 * @route POST /api/images/upload
 */
export const uploadImages = async (req, res) => {
  const { files } = req;
  const { folderName } = req.body; // Lấy tên thư mục con từ request body
  console.log(files, folderName);
  if (!files || files.length === 0) {
    return res.status(400).json({ error: "No files uploaded." });
  }
  if (!folderName) {
    return res.status(400).json({ error: "Folder name is required." });
  }

  try {
    // 1. Tạo thư mục con trên Drive
    const parentFolderId = process.env.FOLDER_ID; // ID thư mục cha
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
    const newFolderId = folder.data.id;

    // 2. Tối ưu và tải từng file lên thư mục con đó
    const uploadPromises = files.map(async (file) => {
      const optimizedBuffer = await sharp(file.buffer)
        .jpeg({ quality: 80 })
        .toBuffer();

      const response = await drive.files.create({
        requestBody: {
          name: `optimized-${file.originalname.split(".")[0]}.jpeg`,
          mimeType: "image/jpeg",
          parents: [newFolderId],
          supportsAllDrives: true,
        },
        media: {
          mimeType: "image/jpeg",
          body: Readable.from(optimizedBuffer),
        },
        fields: "id, webViewLink, webContentLink",
      });

      // 3. Cấp quyền công khai cho file
      await drive.permissions.create({
        fileId: response.data.id,
        requestBody: { role: "reader", type: "anyone" },
      });

      return response.data;
    });

    const results = await Promise.all(uploadPromises);

    res.status(200).json({
      message: "Files uploaded successfully!",
      folderId: newFolderId,
      files: results,
    });
  } catch (error) {
    console.error("Error processing files:", error.message);
    res.status(500).json({ error: "Failed to process files" });
  }
};

/**
 * @description Lấy danh sách file từ một thư mục trên Drive
 * @route GET /api/images/folder/:folderId
 */
export const listImages = async (req, res) => {
  const { folderId } = req.params;
  try {
    const response = await drive.files.list({
      q: `'${folderId}' in parents and trashed = false`,
      fields: "files(id, name, mimeType, webViewLink, webContentLink)",
      pageSize: 100,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    });
    res.status(200).json(response.data.files);
  } catch (error) {
    console.error("Error listing files:", error.message);
    res.status(500).json({ error: "Failed to list files" });
  }
};

/**
 * @description Xóa một file trên Drive bằng ID
 * @route DELETE /api/images/:fileId
 */
export const deleteImage = async (req, res) => {
  const { fileId } = req.params;
  try {
    await drive.files.delete({ fileId: fileId });
    res.status(200).json({ message: `File ${fileId} deleted successfully.` });
  } catch (error) {
    console.error("Error deleting file:", error.message);
    res.status(500).json({ error: "Failed to delete file" });
  }
};
