-- ============================================================================
-- OBJECTION NEWS — COMPLETE SUPABASE POSTGRESQL SCHEMA
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USERS TABLE (Matches authController.js, authMiddleware.js, userAdminController.js)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'User' CHECK (role IN ('SuperAdmin', 'Admin', 'User')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  bio TEXT DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  avatar TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES TABLE (Bilingual English + Hindi)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) UNIQUE NOT NULL,
  "nameHindi" VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  "showInNav" BOOLEAN NOT NULL DEFAULT TRUE,
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. INDIAN STATES & UNION TERRITORIES TABLE (All 28 States + 8 UTs)
CREATE TABLE IF NOT EXISTS public.states (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  name_hindi VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  type VARCHAR(20) NOT NULL DEFAULT 'State' CHECK (type IN ('State', 'UT')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. ARTICLES TABLE (Supports All-State tagging, Bilingual text, Media, Direct Publish)
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  "titleHindi" TEXT DEFAULT '',
  slug VARCHAR(255) UNIQUE NOT NULL,
  summary TEXT DEFAULT '',
  "summaryHindi" TEXT DEFAULT '',
  content TEXT NOT NULL,
  "contentHindi" TEXT DEFAULT '',
  category VARCHAR(100) NOT NULL,
  state VARCHAR(100) DEFAULT 'National',
  district VARCHAR(100) DEFAULT '',
  image TEXT DEFAULT '',
  video TEXT DEFAULT '',
  "imageCaption" TEXT DEFAULT '',
  tags TEXT[] DEFAULT '{}',
  status VARCHAR(20) NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  "isBreaking" BOOLEAN NOT NULL DEFAULT FALSE,
  "isFeatured" BOOLEAN NOT NULL DEFAULT FALSE,
  "isTrending" BOOLEAN NOT NULL DEFAULT FALSE,
  views BIGINT NOT NULL DEFAULT 0,
  author_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  "authorName" VARCHAR(120) DEFAULT 'Objection News Desk',
  published_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LIVE UPDATES / INSTANT PUSH NEWS TABLE (Admin/SuperAdmin Push + WhatsApp Sync)
CREATE TABLE IF NOT EXISTS public.live_updates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  "titleHindi" TEXT DEFAULT '',
  content TEXT DEFAULT '',
  state VARCHAR(100) DEFAULT 'National',
  category VARCHAR(100) DEFAULT 'Breaking',
  image_url TEXT DEFAULT '',
  source VARCHAR(100) DEFAULT 'Newsroom Desk',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. BOOKMARKS TABLE (Reader Saved Articles)
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, article_id)
);

-- 7. NEWSLETTER SUBSCRIBERS
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ACTIVITY LOGS (Audit trail for SuperAdmin)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  user_name VARCHAR(120),
  action TEXT NOT NULL,
  entity VARCHAR(60),
  entity_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR FAST FILTERING BY STATE, CATEGORY, SLUG & BREAKING NEWS
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_articles_status_published ON public.articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_category ON public.articles(category);
CREATE INDEX IF NOT EXISTS idx_articles_state ON public.articles(state);
CREATE INDEX IF NOT EXISTS idx_articles_breaking ON public.articles("isBreaking") WHERE "isBreaking" = TRUE;
CREATE INDEX IF NOT EXISTS idx_live_updates_active ON public.live_updates(is_active, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Public can ONLY read published news & active live updates.
-- All writes happen securely through your Express backend (service_role key).
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.states ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published articles" ON public.articles;
CREATE POLICY "Public read published articles"
ON public.articles FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories"
ON public.categories FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read states" ON public.states;
CREATE POLICY "Public read states"
ON public.states FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read active live updates" ON public.live_updates;
CREATE POLICY "Public read active live updates"
ON public.live_updates FOR SELECT USING (is_active = TRUE);

-- ============================================================================
-- SEED DEFAULT CATEGORIES
-- ============================================================================
INSERT INTO public.categories (name, "nameHindi", slug, "showInNav", position)
VALUES
  ('National', 'राष्ट्रीय', 'national', TRUE, 1),
  ('Jharkhand', 'झारखंड', 'jharkhand', TRUE, 2),
  ('Bihar', 'बिहार', 'bihar', TRUE, 3),
  ('Odisha', 'ओडिशा', 'odisha', TRUE, 4),
  ('Markets & Economy', 'बाजार व अर्थव्यवस्था', 'markets-economy', TRUE, 5),
  ('Companies', 'कंपनियां', 'companies', TRUE, 6),
  ('Politics', 'राजनीति', 'politics', TRUE, 7),
  ('Tech', 'टेक', 'tech', TRUE, 8),
  ('Education', 'शिक्षा', 'education', TRUE, 9),
  ('Sports', 'खेल', 'sports', TRUE, 10),
  ('Entertainment', 'मनोरंजन', 'entertainment', TRUE, 11),
  ('Opinion', 'विचार', 'opinion', TRUE, 12)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SEED ALL 28 INDIAN STATES + 8 UNION TERRITORIES (+ NATIONAL)
-- ============================================================================
INSERT INTO public.states (name, name_hindi, slug, type)
VALUES
  ('National', 'राष्ट्रीय (पूरा भारत)', 'national', 'State'),
  ('Andhra Pradesh', 'आंध्र प्रदेश', 'andhra-pradesh', 'State'),
  ('Arunachal Pradesh', 'अरुणाचल प्रदेश', 'arunachal-pradesh', 'State'),
  ('Assam', 'असम', 'assam', 'State'),
  ('Bihar', 'बिहार', 'bihar', 'State'),
  ('Chhattisgarh', 'छत्तीसगढ़', 'chhattisgarh', 'State'),
  ('Goa', 'गोवा', 'goa', 'State'),
  ('Gujarat', 'गुजरात', 'gujarat', 'State'),
  ('Haryana', 'हरियाणा', 'haryana', 'State'),
  ('Himachal Pradesh', 'हिमाचल प्रदेश', 'himachal-pradesh', 'State'),
  ('Jharkhand', 'झारखंड', 'jharkhand', 'State'),
  ('Karnataka', 'कर्नाटक', 'karnataka', 'State'),
  ('Kerala', 'केरल', 'kerala', 'State'),
  ('Madhya Pradesh', 'मध्य प्रदेश', 'madhya-pradesh', 'State'),
  ('Maharashtra', 'महाराष्ट्र', 'maharashtra', 'State'),
  ('Manipur', 'मणिपुर', 'manipur', 'State'),
  ('Meghalaya', 'मेघालय', 'meghalaya', 'State'),
  ('Mizoram', 'मिजोरम', 'mizoram', 'State'),
  ('Nagaland', 'नागालैंड', 'nagaland', 'State'),
  ('Odisha', 'ओडिशा', 'odisha', 'State'),
  ('Punjab', 'पंजाब', 'punjab', 'State'),
  ('Rajasthan', 'राजस्थान', 'rajasthan', 'State'),
  ('Sikkim', 'सिक्किम', 'sikkim', 'State'),
  ('Tamil Nadu', 'तमिलनाडु', 'tamil-nadu', 'State'),
  ('Telangana', 'तेलंगाना', 'telangana', 'State'),
  ('Tripura', 'त्रिपुरा', 'tripura', 'State'),
  ('Uttar Pradesh', 'उत्तर प्रदेश', 'uttar-pradesh', 'State'),
  ('Uttarakhand', 'उत्तराखंड', 'uttarakhand', 'State'),
  ('West Bengal', 'पश्चिम बंगाल', 'west-bengal', 'State'),
  ('Andaman and Nicobar Islands', 'अंडमान और निकोबार द्वीप समूह', 'andaman-nicobar', 'UT'),
  ('Chandigarh', 'चंडीगढ़', 'chandigarh', 'UT'),
  ('Dadra and Nagar Haveli and Daman and Diu', 'दादरा और नगर हवेली और दमन और दीव', 'dadra-nagar-haveli-daman-diu', 'UT'),
  ('Delhi', 'दिल्ली', 'delhi', 'UT'),
  ('Jammu and Kashmir', 'जम्मू और कश्मीर', 'jammu-kashmir', 'UT'),
  ('Ladakh', 'लद्दाख', 'ladakh', 'UT'),
  ('Lakshadweep', 'लक्षद्वीप', 'lakshadweep', 'UT'),
  ('Puducherry', 'पुदुचेरी', 'puducherry', 'UT')
ON CONFLICT (slug) DO NOTHING;