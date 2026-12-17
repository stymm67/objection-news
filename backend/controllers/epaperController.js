import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, hasOwn, logActivity, STAFF_ROLES } from '../utils/helpers.js';

const format = (e) => ({
  _id: e.id,
  id: e.id,
  title: e.title,
  edition: e.edition || 'Main Edition',
  publishDate: e.publish_date,
  coverImage: e.cover_image || '',
  pdfUrl: e.pdf_url || '',
  summary: e.summary || '',
  isActive: e.is_active !== false,
  createdAt: e.created_at
});

const getUserSubscriptionStatus = async (user) => {
  if (!user) return { unlocked: false, pending: false };
  if (STAFF_ROLES.includes(user.role)) return { unlocked: true, pending: false };
  const now = new Date().toISOString();

  const { data: active } = await supabase
    .from('epaper_subscriptions')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .gt('expires_at', now)
    .limit(1)
    .maybeSingle();

  if (active) return { unlocked: true, pending: false };

  const { data: pending } = await supabase
    .from('epaper_subscriptions')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .limit(1)
    .maybeSingle();

  return { unlocked: false, pending: !!pending };
};

// Public: list editions (hides pdfUrl if user doesn't have an active ₹99 / 365-day subscription)
export const getEpapers = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('epapers')
    .select('*')
    .eq('is_active', true)
    .order('publish_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;

  const { unlocked, pending } = await getUserSubscriptionStatus(req.user);
  res.json({
    success: true,
    unlocked,
    pending,
    priceInr: 99,
    durationDays: 365,
    data: (data || []).map((e) => {
      const item = format(e);
      if (!unlocked) item.pdfUrl = '';
      return item;
    })
  });
});

// Logged-in user: submit 12-digit UTR number + payment screenshot after paying ₹99 via UPI
export const submitUpiPayment = asyncHandler(async (req, res) => {
  const utr = String(req.body.utrNumber || '').trim();
  const screenshotUrl = String(req.body.screenshotUrl || '').trim();

  if (!utr || utr.length < 8) {
    throw httpError(400, 'Please enter a valid UPI UTR / Reference number.');
  }
  if (!screenshotUrl) {
    throw httpError(400, 'Please upload your payment screenshot.');
  }

  const { data: existingPending } = await supabase
    .from('epaper_subscriptions')
    .select('id')
    .eq('user_id', req.user.id)
    .eq('status', 'pending')
    .limit(1)
    .maybeSingle();

  if (existingPending) {
    throw httpError(409, 'You already have a payment pending verification. Please wait for approval.');
  }

  const { data, error } = await supabase
    .from('epaper_subscriptions')
    .insert([{
      user_id: req.user.id,
      user_email: req.user.email || '',
      user_name: req.user.name || '',
      utr_number: utr,
      screenshot_url: screenshotUrl,
      plan_name: 'Yearly E-Paper (12 Months)',
      price_inr: 99,
      status: 'pending'
    }])
    .select()
    .single();
  if (error) throw error;

  res.status(201).json({
    success: true,
    message: 'Payment & screenshot submitted! Once verified, your E-Paper access will unlock for 12 months (365 days).',
    data
  });
});

// Staff: list all UPI subscription requests
export const getEpaperSubscriptionsAdmin = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('epaper_subscriptions')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ success: true, data: data || [] });
});

// Staff: approve or reject a UPI subscription request (365 days access on approve)
export const updateEpaperSubscriptionAdmin = asyncHandler(async (req, res) => {
  const action = String(req.body.status || '').toLowerCase();
  if (!['active', 'rejected'].includes(action)) {
    throw httpError(400, 'Status must be "active" or "rejected".');
  }

  const payload = { status: action };
  if (action === 'active') {
    const now = new Date();
    const expires = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    payload.starts_at = now.toISOString();
    payload.expires_at = expires.toISOString();
  }

  const { data, error } = await supabase
    .from('epaper_subscriptions')
    .update(payload)
    .eq('id', req.params.id)
    .select()
    .single();
  if (error) throw error;

  await logActivity(req, action === 'active' ? 'approved' : 'rejected', 'epaper_subscription', data.user_email || data.utr_number);
  res.json({ success: true, data });
});

// Staff (Admin + SuperAdmin): full list of editions
export const getEpapersAdmin = asyncHandler(async (req, res) => {
  const { data, error } = await supabase
    .from('epapers')
    .select('*')
    .order('publish_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ success: true, data: (data || []).map(format) });
});

export const createEpaper = asyncHandler(async (req, res) => {
  const title = String(req.body.title || '').trim();
  const pdfUrl = String(req.body.pdfUrl || '').trim();
  if (!title) throw httpError(400, 'E-Paper title is required');
  if (!pdfUrl) throw httpError(400, 'PDF or E-Paper link is required');

  const { data, error } = await supabase.from('epapers').insert([{
    title,
    edition: String(req.body.edition || 'Main Edition').trim(),
    publish_date: req.body.publishDate || new Date().toISOString().slice(0, 10),
    cover_image: String(req.body.coverImage || '').trim(),
    pdf_url: pdfUrl,
    summary: String(req.body.summary || '').trim(),
    is_active: hasOwn(req.body, 'isActive') ? !!req.body.isActive : true,
    created_by: req.user.id
  }]).select().single();
  if (error) throw error;

  await logActivity(req, 'created', 'epaper', title);
  res.status(201).json({ success: true, data: format(data) });
});

export const updateEpaper = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('epapers').select('*').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'E-Paper edition not found');

  const payload = {};
  if (hasOwn(req.body, 'title')) payload.title = String(req.body.title).trim();
  if (hasOwn(req.body, 'edition')) payload.edition = String(req.body.edition).trim();
  if (hasOwn(req.body, 'publishDate')) payload.publish_date = req.body.publishDate;
  if (hasOwn(req.body, 'coverImage')) payload.cover_image = String(req.body.coverImage).trim();
  if (hasOwn(req.body, 'pdfUrl')) payload.pdf_url = String(req.body.pdfUrl).trim();
  if (hasOwn(req.body, 'summary')) payload.summary = String(req.body.summary).trim();
  if (hasOwn(req.body, 'isActive')) payload.is_active = !!req.body.isActive;

  const { data, error } = await supabase.from('epapers').update(payload).eq('id', existing.id).select().single();
  if (error) throw error;

  await logActivity(req, 'updated', 'epaper', data.title);
  res.json({ success: true, data: format(data) });
});

export const deleteEpaper = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('epapers').select('*').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'E-Paper edition not found');
  const { error } = await supabase.from('epapers').delete().eq('id', existing.id);
  if (error) throw error;
  await logActivity(req, 'deleted', 'epaper', existing.title);
  res.json({ success: true, message: 'E-Paper deleted' });
});