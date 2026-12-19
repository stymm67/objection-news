// backend/routes/api.js
import express from 'express';
import {
  getArticles, getArticleById, getAdminArticles, createArticle, updateArticle, deleteArticle, getAdminMetrics
} from '../controllers/articleController.js';
import {
  registerUser, loginUser, getMe, updateMe, changePassword, forgotPassword, resetPassword,
  getPasswordResetRequests, generateTempPassword
} from '../controllers/authController.js';
import { toggleBookmark, getUserBookmarks, subscribeNewsletter } from '../controllers/userFeaturesController.js';
import {
  getCategories, getCategoriesAdmin, createCategory, updateCategory, deleteCategory
} from '../controllers/categoryController.js';
import { getLiveFeed, getLiveAdmin, createLive, updateLive, deleteLive } from '../controllers/liveController.js';
import { listMedia, uploadMedia, deleteMedia } from '../controllers/mediaController.js';
import { getActivity } from '../controllers/activityController.js';
import { listUsers, createUser, updateUser, deleteUser } from '../controllers/userAdminController.js';
import { receiveWhatsAppUpdate } from '../controllers/whatsappWebhookController.js';
import { getLiveTicker } from '../controllers/tickerController.js';
import { getExternalNews } from '../controllers/externalNewsController.js';
import {
  getEpapers, getEpapersAdmin, createEpaper, updateEpaper, deleteEpaper,
  submitUpiPayment, getEpaperSubscriptionsAdmin, updateEpaperSubscriptionAdmin
} from '../controllers/epaperController.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { rateLimit } from '../utils/helpers.js';
import { supabase } from '../config/supabase.js';

const router = express.Router();
// Roles: SuperAdmin = everything · Admin = news, categories/cities & live push · User = view only
const staff = [protect, authorizeRoles('SuperAdmin', 'Admin')];
const superOnly = [protect, authorizeRoles('SuperAdmin')];
const articleFiles = upload.fields([{ name: 'imageFile', maxCount: 1 }, { name: 'videoFile', maxCount: 1 }]);
const authLimiter = rateLimit({ max: 30 });

// ---- Auth ----
router.post('/auth/register', authLimiter, registerUser);
router.post('/auth/login', authLimiter, loginUser);
router.post('/auth/forgot-password', authLimiter, forgotPassword);
router.post('/auth/reset-password', authLimiter, resetPassword);
router.get('/auth/me', protect, getMe);
router.put('/auth/me', protect, updateMe);
router.put('/auth/password', protect, authLimiter, changePassword);

// ---- Public reading (no login needed) ----
router.get('/articles', getArticles);
router.get('/articles/:id', optionalAuth, getArticleById);
router.get('/categories', getCategories);
router.get('/live', getLiveFeed);
router.get('/ticker', getLiveTicker);
router.get('/external-news', getExternalNews);
router.post('/newsletter/subscribe', subscribeNewsletter);

// ---- Dynamic Open Graph Share Preview (WhatsApp / Facebook / Twitter) ----
router.get('/share/article/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const { data: article } = await supabase
      .from('articles')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    const siteUrl = 'https://www.objectionnews.in';
    const articleUrl = `${siteUrl}/article/${encodeURIComponent(slug)}`;

    const rawTitle =
      article?.titleEnglish ||
      article?.title_english ||
      article?.titleHindi ||
      article?.title_hindi ||
      article?.title ||
      'Objection News';
    const title = String(rawTitle).replace(/"/g, '&quot;');

    const rawDesc =
      article?.summaryEnglish ||
      article?.summary_english ||
      article?.summaryHindi ||
      article?.summary_hindi ||
      article?.summary ||
      article?.contentEnglish ||
      article?.content_english ||
      article?.contentHindi ||
      article?.content_hindi ||
      article?.content ||
      'Latest news from Objection News';

    const description = String(rawDesc)
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .replace(/"/g, '&quot;')
      .trim()
      .slice(0, 150);

    const image = article?.image_url || article?.image || `${siteUrl}/logo.png`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(`<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Objection News" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:image" content="${image}" />
  <meta property="og:url" content="${articleUrl}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:description" content="${description}" />
  <meta name="twitter:image" content="${image}" />
  <meta http-equiv="refresh" content="0;url=${articleUrl}" />
</head>
<body>
  <script>window.location.replace(${JSON.stringify(articleUrl)});</script>
  <p>Redirecting to <a href="${articleUrl}">${title}</a>…</p>
</body>
</html>`);
  } catch (err) {
    console.error('Share preview error:', err);
    return res.redirect(`https://www.objectionnews.in/article/${encodeURIComponent(req.params.slug)}`);
  }
});

// ---- E-Paper (₹99/month UPI subscription) ----
router.get('/epapers', optionalAuth, getEpapers);
router.post('/epapers/subscribe-upi', protect, submitUpiPayment);
router.get('/admin/epapers', ...staff, getEpapersAdmin);
router.post('/admin/epapers', ...staff, createEpaper);
router.put('/admin/epapers/:id', ...staff, updateEpaper);
router.delete('/admin/epapers/:id', ...staff, deleteEpaper);
router.get('/admin/epapers/subscriptions', ...staff, getEpaperSubscriptionsAdmin);
router.put('/admin/epapers/subscriptions/:id', ...staff, updateEpaperSubscriptionAdmin);

// ---- Public Indian States & UTs list (All 28 States + 8 UTs) ----
router.get('/states', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('states')
      .select('id, name, name_hindi, slug, type')
      .eq('is_active', true)
      .order('id', { ascending: true });

    if (error) return res.status(400).json({ success: false, message: error.message });
    return res.json({ success: true, data: data || [] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to load states.' });
  }
});

// ---- WhatsApp Channel Auto-Sync Webhook ----
router.post('/webhooks/whatsapp', receiveWhatsAppUpdate);

// ---- Signed-in readers (User role: read & bookmark only) ----
router.post('/bookmarks/toggle', protect, toggleBookmark);
router.get('/bookmarks', protect, getUserBookmarks);

// ---- SuperAdmin + Admin: push & manage news articles ----
router.get('/admin/metrics', ...staff, getAdminMetrics);
router.get('/admin/articles', ...staff, getAdminArticles);
router.post('/articles', ...staff, articleFiles, createArticle);
router.put('/articles/:id', ...staff, articleFiles, updateArticle);
router.delete('/articles/:id', ...staff, deleteArticle);

// ---- SuperAdmin + Admin: push & manage instant live breaking updates ----
router.get('/admin/live', ...staff, getLiveAdmin);
router.post('/admin/live', ...staff, createLive);
router.put('/admin/live/:id', ...staff, updateLive);
router.delete('/admin/live/:id', ...staff, deleteLive);

// ---- SuperAdmin + Admin: media uploads ----
router.get('/admin/media', ...staff, listMedia);
router.post('/admin/media', ...staff, upload.single('imageFile'), uploadMedia);
router.delete('/admin/media/:name', ...staff, deleteMedia);

// ---- SuperAdmin + Admin: categories & state cities ----
router.get('/admin/categories', ...staff, getCategoriesAdmin);
router.post('/admin/categories', ...staff, createCategory);
router.put('/admin/categories/:id', ...staff, updateCategory);
router.delete('/admin/categories/:id', ...staff, deleteCategory);

// ---- Password Reset Requests (Admin generates temporary password) ----
router.get('/admin/password-reset-requests', ...staff, getPasswordResetRequests);
router.post('/admin/password-reset-requests/:id/generate', ...staff, generateTempPassword);

// ---- SuperAdmin only: users & activity logs ----
router.get('/admin/activity', ...superOnly, getActivity);

router.get('/admin/users', ...superOnly, listUsers);
router.post('/admin/users', ...superOnly, createUser);
router.put('/admin/users/:id', ...superOnly, updateUser);
router.delete('/admin/users/:id', ...superOnly, deleteUser);

export default router;