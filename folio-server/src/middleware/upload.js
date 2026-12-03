import multer from "multer";
import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const IMAGES = ["image/jpeg", "image/png", "image/webp"];
const FILES = ["application/pdf", "application/epub+zip"];

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.fieldname === "cover" ? IMAGES.includes(file.mimetype) : FILES.includes(file.mimetype);
    cb(ok ? null : new Error(`Unsupported file type for ${file.fieldname}.`), ok);
  },
}).fields([{ name: "cover", maxCount: 1 }, { name: "file", maxCount: 1 }]);

export function uploadBuffer(buffer, { folder, resourceType = "image" }) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `folio/${folder}`, resource_type: resourceType, colors: resourceType === "image" }, (err, r) => (err ? reject(err) : resolve(r)))
      .end(buffer);
  });
}
export const destroyAsset = (publicId, resourceType = "image") =>
  publicId ? cloudinary.uploader.destroy(publicId, { resource_type: resourceType }).catch(() => {}) : null;

// Pick the spine colour from the cover and one of Folio's two ink tones for readable text.
export function paletteFrom(res) {
  const hex = res?.colors?.[0]?.[0];
  if (!hex) return {};
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return { color: hex.toLowerCase(), ink: lum > 0.6 ? "#344837" : "#e2d2a3" };
}
