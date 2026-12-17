import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRoutes from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isProd = process.env.NODE_ENV === 'production';

// Render / reverse proxy ke peeche accurate client IP ke liye
app.set('trust proxy', 1);

if (!process.env.JWT_SECRET) {
  console.error('[Config Error]: JWT_SECRET is not set in backend/.env – login and registration will fail.');
}

// 1. Security HTTP Headers
app.use(helmet({
  contentSecurityPolicy: false, // React SPA + external images/fonts ko break hone se rokne ke liye
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// 2. CORS Configuration
const defaultOrigins = [
  'https://objectionnews.in',
  'https://www.objectionnews.in',
  'https://objectionnews.vercel.app',
  ...(!isProd ? ['http://localhost:5173'] : []),
];

const configuredOrigins = [process.env.FRONTEND_URL, process.env.CLIENT_URL]
  .filter(Boolean)
  .flatMap(value => value.split(',').map(origin => origin.trim()))
  .filter(Boolean);

const allowedOrigins = [...new Set([...defaultOrigins, ...configuredOrigins])];

app.use(cors({
  origin(origin, callback) {
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      origin.endsWith('.onrender.com')
    ) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true
}));

// 3. Body size limit reduced (DoS protection)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ limit: '5mb', extended: true }));

// 4. Global API Rate Limiter (15 min mein max 300 requests per IP)
const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' }
});
app.use('/api', globalApiLimiter);

// Health check endpoint
app.get('/api/health', (req, res) => res.json({ status: 'Operational', database: 'Supabase PostgreSQL' }));

// Central API Routes
app.use('/api', apiRoutes);

// Unknown /api routes return JSON 404
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Serve built React frontend (for single-service Render deployment)
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

// SPA fallback for React Router routes
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(frontendDistPath, 'index.html'));
});

// 5. Global error handler (no internal details leaked in production)
app.use((err, req, res, next) => {
  if (!err.status) console.error('[Error Stack]:', err.stack || err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    err.status = 400;
    err.message = 'File size limit exceeded';
  }
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: isProd && status === 500 ? 'Internal Server Error' : (err.message || 'Internal Server Error')
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Objection News Server running on Port ${PORT} with Supabase]`);
});