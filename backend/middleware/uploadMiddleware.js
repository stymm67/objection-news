import multer from 'multer';

const storage = multer.memoryStorage();

const IMAGE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VIDEO = ['video/mp4', 'video/webm'];

const fileFilter = (req, file, cb) => {
  const allowed = file.fieldname === 'videoFile' ? VIDEO : IMAGE;
  if (allowed.includes(file.mimetype)) return cb(null, true);
  const err = new Error(file.fieldname === 'videoFile'
    ? 'Only MP4 or WEBM videos are supported.'
    : 'Only image files (JPEG, PNG, WEBP, GIF) are supported.');
  err.status = 400;
  cb(err, false);
};

// Hard ceiling is the video limit (50 MB); images are checked against 5 MB in utils/storage.js.
export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter
});
