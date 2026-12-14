// backend/controllers/whatsappWebhookController.js
import { supabase } from '../config/supabase.js';

// POST /api/webhooks/whatsapp
export const receiveWhatsAppUpdate = async (req, res) => {
  try {
    // 1. Verify secret header so strangers cannot post fake news to your site
    const incomingSecret = req.headers['x-webhook-secret'] || req.query.secret;
    if (!process.env.WHATSAPP_WEBHOOK_SECRET || incomingSecret !== process.env.WHATSAPP_WEBHOOK_SECRET) {
      return res.status(401).json({ success: false, message: 'Invalid webhook secret.' });
    }

    // 2. Accept standard payload fields from Make / Zapier / n8n / Twilio
    const text = (req.body.text || req.body.message || req.body.body || '').trim();
    const mediaUrl = req.body.mediaUrl || req.body.image || null;
    const publishAsArticle = Boolean(req.body.publishAsArticle);

    if (!text) {
      return res.status(400).json({ success: false, message: 'Message text is required.' });
    }

    // Split first line as headline, rest as body
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const headline = lines[0].slice(0, 180);
    const body = lines.slice(1).join('\n\n') || headline;

    // 3. Insert directly into your Live News feed (`live_updates` / `live` table)
    // Note: Check your exact table name in backend/controllers/liveController.js if different
    const { data: liveItem, error: liveError } = await supabase
      .from('live_updates')
      .insert({
        title: headline,
        content: body,
        image_url: mediaUrl,
        source: 'WhatsApp Channel',
        is_active: true,
      })
      .select()
      .single();

    if (liveError) {
      console.error('WhatsApp live insert error:', liveError.message);
      return res.status(400).json({ success: false, message: liveError.message });
    }

    // 4. Optional: Also publish as a full news article if `publishAsArticle: true` is passed
    let article = null;
    if (publishAsArticle) {
      const slug = `${headline.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;
      const { data: createdArticle } = await supabase
        .from('articles')
        .insert({
          title: headline,
          slug,
          summary: body.slice(0, 240),
          content: body,
          image: mediaUrl,
          status: 'published',
          is_breaking: true,
        })
        .select()
        .single();
      article = createdArticle;
    }

    return res.status(201).json({
      success: true,
      message: 'WhatsApp update synced to website.',
      live: liveItem,
      article,
    });
  } catch (err) {
    console.error('WhatsApp webhook error:', err);
    return res.status(500).json({ success: false, message: 'Failed to process WhatsApp update.' });
  }
};