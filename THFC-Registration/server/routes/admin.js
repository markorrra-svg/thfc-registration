/**
 * routes/admin.js
 * ----------------------------------------------------------------
 * Private, token-protected routes for YOU (the club admin) only.
 * These are the ONLY way to reach responses.xlsx or the uploaded
 * receipts — neither file is ever served by the static middleware.
 *
 * Every route here checks req.query.key (or an
 * "x-admin-key" header) against process.env.ADMIN_KEY. Requests
 * without a matching key get a 403 — no exceptions.
 *
 * Usage once deployed:
 *   https://your-backend-url/admin/export?key=YOUR_SECRET_KEY
 *   https://your-backend-url/admin/uploads?key=YOUR_SECRET_KEY
 *   https://your-backend-url/admin/uploads/<filename>?key=YOUR_SECRET_KEY
 * ----------------------------------------------------------------
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { RESPONSES_PATH } = require('../utils/excelHandler');
const { UPLOAD_DIR } = require('../utils/uploadConfig');

const router = express.Router();

function checkAdminKey(req, res, next) {
  const provided = req.query.key || req.headers['x-admin-key'];
  const expected = process.env.ADMIN_KEY;

  if (!expected) {
    return res.status(500).json({
      ok: false,
      message: 'ADMIN_KEY is not configured on the server. Set it in your .env file.',
    });
  }

  if (!provided || provided !== expected) {
    return res.status(403).json({ ok: false, message: 'Forbidden — invalid or missing admin key.' });
  }

  next();
}

// Download the private Excel workbook
router.get('/export', checkAdminKey, (req, res) => {
  if (!fs.existsSync(RESPONSES_PATH)) {
    return res.status(404).json({ ok: false, message: 'No responses have been submitted yet.' });
  }
  res.download(RESPONSES_PATH, 'THFC-responses.xlsx');
});

// List all uploaded receipt filenames
router.get('/uploads', checkAdminKey, (req, res) => {
  const files = fs.readdirSync(UPLOAD_DIR).filter((f) => f !== '.gitkeep');
  res.json({ ok: true, files });
});

// Download one specific receipt by filename
router.get('/uploads/:filename', checkAdminKey, (req, res) => {
  const requested = path.basename(req.params.filename); // strip any path traversal
  const filePath = path.join(UPLOAD_DIR, requested);

  if (!filePath.startsWith(UPLOAD_DIR) || !fs.existsSync(filePath)) {
    return res.status(404).json({ ok: false, message: 'File not found.' });
  }
  res.sendFile(filePath);
});

module.exports = router;
