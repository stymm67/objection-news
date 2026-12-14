import path from 'path';
import { supabase, STORAGE_BUCKET, VIDEO_BUCKET } from '../config/supabase.js';
import { httpError } from './helpers.js';

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

export const uploadImage = async (file, prefix = 'article') => {
  if (!file) return null;
  const ext = EXT[file.mimetype];
  if (!ext) throw httpError(400, 'Only JPEG, PNG, WEBP or GIF images are supported.');
  if (file.size > 5 * 1024 * 1024) throw httpError(400, 'Image is larger than 5 MB');
  const safe = path.parse(file.originalname).name.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40) || prefix;
  const objectName = `${Date.now()}-${safe}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectName, file.buffer, { contentType: file.mimetype, upsert: false });
  if (error) throw httpError(500, `Image upload failed: ${error.message}`);

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(objectName);
  return { name: objectName, url: data.publicUrl };
};

export const publicUrlFor = (name) => supabase.storage.from(STORAGE_BUCKET).getPublicUrl(name).data.publicUrl;

const VIDEO_EXT = { 'video/mp4': 'mp4', 'video/webm': 'webm' };
export const MAX_VIDEO_MB = 50; // Supabase free plan allows up to 50 MB per file

export const uploadVideo = async (file) => {
  if (!file) return null;
  const ext = VIDEO_EXT[file.mimetype];
  if (!ext) throw httpError(400, 'Only MP4 or WEBM videos can be uploaded. For other formats paste a YouTube link.');
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw httpError(400, `Video is larger than ${MAX_VIDEO_MB} MB. Paste a YouTube link instead.`);
  const safe = path.parse(file.originalname).name.replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 40) || 'video';
  const objectName = `${Date.now()}-${safe}.${ext}`;
  const { error } = await supabase.storage.from(VIDEO_BUCKET).upload(objectName, file.buffer, { contentType: file.mimetype, upsert: false });
  if (error) throw httpError(500, `Video upload failed: ${error.message}`);
  const { data } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(objectName);
  return { name: objectName, url: data.publicUrl };
};
