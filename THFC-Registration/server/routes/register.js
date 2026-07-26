/**
 * routes/register.js
 * ----------------------------------------------------------------
 * POST /api/register
 * Validates the incoming registration, stores the uploaded receipt
 * in /server/uploads, appends one row to /server/responses.xlsx,
 * and never exposes either file publicly.
 * ----------------------------------------------------------------
 */

const express = require('express');
const path = require('path');
const fs = require('fs');
const { upload, UPLOAD_DIR } = require('../utils/uploadConfig');
const { appendResponseRow } = require('../utils/excelHandler');

const router = express.Router();

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[0-9+\-\s()]{7,16}$/;

function fail(res, status, message) {
  return res.status(status).json({ ok: false, message });
}

router.post('/register', (req, res) => {
  upload.single('receipt')(req, res, async (err) => {
    if (err) {
      if (err.message === 'INVALID_FILE_TYPE') {
        return fail(res, 400, 'Only JPG, PNG or PDF receipts are allowed.');
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        return fail(res, 400, 'Receipt file exceeds the 10 MB limit.');
      }
      return fail(res, 400, 'Could not process the uploaded file.');
    }

    try {
      const body = req.body;
      const requiredFields = [
        'parentName', 'city', 'country', 'whatsapp', 'email',
        'preferredLanguage', 'motherChallenge', 'homeschoolChallenge',
        'fears', 'sessionExpectations', 'weakness', 'strength',
      ];

      for (const field of requiredFields) {
        if (!body[field] || !String(body[field]).trim()) {
          if (req.file) fs.unlink(req.file.path, () => {});
          return fail(res, 400, `Missing required field: ${field}`);
        }
      }

      if (!emailRegex.test(body.email.trim())) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return fail(res, 400, 'Invalid email address.');
      }

      if (!phoneRegex.test(body.whatsapp.trim())) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return fail(res, 400, 'Invalid WhatsApp number.');
      }

      if (!req.file) {
        return fail(res, 400, 'A payment receipt file is required.');
      }

      let children = [];
      let childStrengths = {};
      let childExpectations = {};
      try {
        children = JSON.parse(body.children || '[]');
        childStrengths = JSON.parse(body.childStrengths || '{}');
        childExpectations = JSON.parse(body.childExpectations || '{}');
      } catch (parseErr) {
        fs.unlink(req.file.path, () => {});
        return fail(res, 400, 'Malformed children data.');
      }

      if (!Array.isArray(children) || children.length === 0) {
        fs.unlink(req.file.path, () => {});
        return fail(res, 400, 'At least one child is required.');
      }

      const childrenSummary = children
        .map((c) => `${c.name} (age ${c.age})`)
        .join('; ');

      const strengthsSummary = Object.entries(childStrengths)
        .filter(([, v]) => v && v.trim())
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');

      const expectationsSummary = Object.entries(childExpectations)
        .filter(([, v]) => v && v.trim())
        .map(([k, v]) => `${k}: ${v}`)
        .join(' | ');

      const relativeReceiptPath = path.relative(
        path.join(__dirname, '..'),
        req.file.path
      );

      await appendResponseRow({
        timestamp: new Date().toISOString(),
        parentName: body.parentName.trim(),
        children: childrenSummary,
        city: body.city.trim(),
        country: body.country.trim(),
        whatsapp: body.whatsapp.trim(),
        email: body.email.trim(),
        preferredLanguage: body.preferredLanguage,
        motherChallenge: body.motherChallenge.trim(),
        homeschoolChallenge: body.homeschoolChallenge.trim(),
        fears: body.fears.trim(),
        question1: (body.question1 || '').trim(),
        question2: (body.question2 || '').trim(),
        question3: (body.question3 || '').trim(),
        sessionExpectations: body.sessionExpectations.trim(),
        weakness: body.weakness.trim(),
        strength: body.strength.trim(),
        childStrengths: strengthsSummary,
        childExpectations: expectationsSummary,
        receiptFileName: req.file.filename,
        receiptFilePath: relativeReceiptPath,
      });

      return res.status(200).json({ ok: true, message: 'Registration received.' });
    } catch (e) {
      console.error('Registration error:', e);
      if (req.file) fs.unlink(req.file.path, () => {});
      return fail(res, 500, 'Server error while saving your registration. Please try again.');
    }
  });
});

module.exports = router;
