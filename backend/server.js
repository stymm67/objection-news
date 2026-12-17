import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import apiRoutes from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

if (!process.env.JWT_SECRET) {
  console.error('[Config Error]: JWT_SECRET is not set in backend/.env – login and registration will fail.');
}

const defaultOrigins = [
  'https://objectionnews.in',
  'https://www.objectionnews.in',
  'https://objectionnews.vercel.app',
  'http://localhost:5173',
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
      origin.endsWith('.trycloudflare.com') ||
      origin.endsWith('.onrender.com')
    ) {
      return callback(null, true);
    }
    return callback(new Error('Origin is not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Central API Routes
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => res.json({ status: 'Operational', database: 'Supabase PostgreSQL' }));

// Unknown /api routes return JSON 404 (so they don't fall through to index.html)
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// Serve built React frontend (for single-service Render deployment)
const frontendDistPath = path.join(__dirname, '../frontend/dist');
app.use(express.static(frontendDistPath));

// SPA fallback for React Router routes (/admin, /category/..., etc.)
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(frontendDistPath, 'index.html'));
});

// Global error handler
app.use((err, req, res, next) => {
  if (!err.status) console.error('[Error Stack]:', err.stack || err);
  if (err.code === 'LIMIT_FILE_SIZE') err.status = 400, err.message = 'File size limit exceeded';
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Objection News Server running on Port ${PORT} with Supabase]`);
});