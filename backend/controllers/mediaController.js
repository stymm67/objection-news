import { supabase, STORAGE_BUCKET } from '../config/supabase.js';
import { asyncHandler, httpError, logActivity } from '../utils/helpers.js';
import { uploadImage, publicUrlFor } from '../utils/storage.js';

export const listMedia = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).list('', {
    limit: 200, sortBy: { column: 'created_at', order: 'desc' }
  });
  if (error) throw httpError(500, `Could not read storage bucket "${STORAGE_BUCKET}": ${error.message}`);
  const files = (data || [])
    .filter((f) => f.name && !f.name.startsWith('.') && f.id !== null)
    .map((f) => ({
      name: f.name,
      url: publicUrlFor(f.name),
      size: f.metadata?.size || 0,
      createdAt: f.created_at
    }));
  res.json({ success: true, data: files });
});

export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, 'Choose an image to upload');
  const uploaded = await uploadImage(req.file, 'media');
  await logActivity(req, 'uploaded', 'image', uploaded.name);
  res.status(201).json({ success: true, data: { ...uploaded, size: req.file.size } });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const name = String(req.params.name || '');
  if (!name || name.includes('/') || name.includes('..')) throw httpError(400, 'Invalid file name');
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([name]);
  if (error) throw httpError(500, error.message);
  await logActivity(req, 'deleted', 'image', name);
  res.json({ success: true, message: 'Image deleted' });
});
