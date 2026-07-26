/**
 * server.js
 * ----------------------------------------------------------------
 * THFC Early Years Homeschooling Registration — backend entry point.
 *
 * - Serves the static client (client/) as the public website.
 * - Exposes POST /api/register for form submissions.
 * - Exposes token-protected /admin/* routes for retrieving the
 *   private responses.xlsx and uploaded receipts.
 * - NEVER serves /uploads or responses.xlsx through static
 *   middleware — they are only reachable via the admin routes,
 *   which require ADMIN_KEY.
 * ----------------------------------------------------------------
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');

const registerRoute = require('./routes/register');
const adminRoute = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Basic hardening / sane defaults
app.disable('x-powered-by');
app.use(cors({ origin: process.env.ALLOWED_ORIGIN || '*' }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// --- Public client (frontend) ---
// Only client/ is exposed. server/uploads and responses.xlsx live
// OUTSIDE this directory tree entirely, so there is no static route
// that could ever reach them.
const CLIENT_DIR = path.join(__dirname, '..', 'client');
app.use(express.static(CLIENT_DIR));

// --- API ---
app.use('/api', registerRoute);

// --- Private admin routes (token protected, see routes/admin.js) ---
app.use('/admin', adminRoute);

// Health check for uptime monitors / hosting platforms
app.get('/healthz', (req, res) => res.status(200).json({ ok: true }));

// Explicitly block direct requests to the private files/folder by name,
// even though they are never inside CLIENT_DIR and could not actually be
// served by express.static. This turns an accidental probe into a clean
// 404 instead of silently falling through to the SPA fallback below.
app.get(['/responses.xlsx', '/uploads', '/uploads/*'], (req, res) => {
  res.status(404).json({ ok: false, message: 'Not found.' });
});

// Fallback to index.html for any unmatched non-API route
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/admin')) return next();
  res.sendFile(path.join(CLIENT_DIR, 'index.html'));
});

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ ok: false, message: 'Unexpected server error.' });
});

app.listen(PORT, () => {
  console.log(`THFC registration server running on http://localhost:${PORT}`);
  if (!process.env.ADMIN_KEY) {
    console.warn('⚠  ADMIN_KEY is not set — /admin routes will be disabled until you set it in .env');
  }
});
