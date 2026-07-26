/* ============================================================
   THFC Registration — client logic
   ============================================================ */
(() => {
  'use strict';

  /* ----------------------------------------------------------------
     BACKEND URL
     If you deploy the frontend (this client/ folder) separately from
     the backend — e.g. client on EdgeOne Pages, server on Railway or
     Render — set API_BASE_URL to your backend's full URL, e.g.
       const API_BASE_URL = 'https://thfc-backend.onrender.com';
     If the backend serves this frontend itself (same origin, e.g.
     local development with `npm start`), leave it as an empty string.
     ---------------------------------------------------------------- */
  const API_BASE_URL = '';

  /* ---------- Background: subtle parallax + floating particles ---------- */
  const bgPhoto = document.getElementById('bgPhoto');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!reduceMotion) {
    let targetX = 0, targetY = 0, curX = 0, curY = 0;
    window.addEventListener('mousemove', (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 18;
      targetY = (e.clientY / window.innerHeight - 0.5) * 18;
    });
    window.addEventListener('scroll', () => {
      targetY = (window.scrollY / (document.body.scrollHeight - window.innerHeight || 1)) * -24;
    });
    (function raf() {
      curX += (targetX - curX) * 0.04;
      curY += (targetY - curY) * 0.04;
      if (bgPhoto) bgPhoto.style.transform = `translate(${curX}px, ${curY}px) scale(1.04)`;
      requestAnimationFrame(raf);
    })();
  }

  const particleWrap = document.getElementById('bgParticles');
  if (particleWrap && !reduceMotion) {
    const count = window.innerWidth < 700 ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      p.style.left = Math.random() * 100 + '%';
      p.style.setProperty('--s', 3 + Math.random() * 5 + 'px');
      p.style.setProperty('--d', 14 + Math.random() * 16 + 's');
      p.style.setProperty('--delay', -(Math.random() * 20) + 's');
      particleWrap.appendChild(p);
    }
  }

  /* ---------- Toast (replaces browser alerts) ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg, type = 'info') {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (type === 'error' ? ' toast-error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = 'toast'; }, 3600);
  }

  /* ============================================================
     Children repeater
     ============================================================ */
  const childrenList = document.getElementById('childrenList');
  const addChildBtn = document.getElementById('addChildBtn');
  const childRowTemplate = document.getElementById('childRowTemplate');
  const childrenError = document.getElementById('childrenError');
  const childReflectionsCard = document.getElementById('childReflectionsCard');
  const childReflectionsList = document.getElementById('childReflectionsList');

  let childCounter = 0;

  function addChildRow(prefill) {
    childCounter++;
    const frag = childRowTemplate.content.cloneNode(true);
    const row = frag.querySelector('[data-child-row]');
    row.dataset.childId = childCounter;

    const nameInput = row.querySelector('[data-role="childName"]');
    const ageInput = row.querySelector('[data-role="childAge"]');
    const removeBtn = row.querySelector('[data-role="removeChild"]');

    nameInput.id = `childName_${childCounter}`;
    ageInput.id = `childAge_${childCounter}`;

    if (prefill) {
      nameInput.value = prefill.name || '';
      ageInput.value = prefill.age ?? '';
    }

    nameInput.addEventListener('input', () => { clearFieldError(nameInput.closest('.field')); renderChildReflections(); });
    ageInput.addEventListener('input', () => { clearFieldError(ageInput.closest('.field')); renderChildReflections(); });

    removeBtn.addEventListener('click', () => {
      row.remove();
      updateRemoveButtons();
      renderChildReflections();
    });

    childrenList.appendChild(row);
    updateRemoveButtons();
    renderChildReflections();
  }

  function updateRemoveButtons() {
    const rows = childrenList.querySelectorAll('[data-child-row]');
    rows.forEach((row) => {
      const btn = row.querySelector('[data-role="removeChild"]');
      btn.disabled = rows.length <= 1;
    });
  }

  addChildBtn.addEventListener('click', () => addChildRow());

  function getChildren() {
    const rows = childrenList.querySelectorAll('[data-child-row]');
    return Array.from(rows).map((row) => ({
      name: row.querySelector('[data-role="childName"]').value.trim(),
      age: row.querySelector('[data-role="childAge"]').value.trim(),
      row,
    }));
  }

  /* Per-child strengths/expectations: 3 strengths if under 3, 5 if 3+ */
  function renderChildReflections() {
    const children = getChildren().filter((c) => c.name || c.age !== '');
    if (children.length === 0) {
      childReflectionsCard.style.display = 'none';
      childReflectionsList.innerHTML = '';
      return;
    }
    childReflectionsCard.style.display = 'block';

    // Preserve any already-typed values before re-render
    const existingValues = {};
    childReflectionsList.querySelectorAll('textarea, input').forEach((el) => {
      existingValues[el.dataset.key] = el.value;
    });

    childReflectionsList.innerHTML = '';

    children.forEach((child, idx) => {
      const age = child.age === '' ? null : Number(child.age);
      const strengthCount = (age !== null && age < 3) ? 3 : 5;
      const label = child.name || `Child ${idx + 1}`;

      const block = document.createElement('div');
      block.className = 'child-block';
      block.dataset.childIndex = idx;

      let html = `<div class="child-block-title">${escapeHtml(label)}${age !== null ? ` <span style="font-weight:500;color:var(--c-ink-faint);">(age ${age})</span>` : ''}</div>`;

      for (let i = 1; i <= strengthCount; i++) {
        const key = `childStrength_${idx}_${i}`;
        html += `
          <div class="field" style="margin-bottom:14px;">
            <label>Strength ${i}</label>
            <input class="input" type="text" data-key="${key}" data-role="childStrength" placeholder="A strength you see in ${escapeHtml(label)}">
          </div>`;
      }

      const expKey = `childExpectation_${idx}`;
      html += `
        <div class="field" style="margin-bottom:0;">
          <label>Expectations from ${escapeHtml(label)}</label>
          <textarea class="textarea" data-key="${expKey}" data-role="childExpectation" placeholder="What do you hope ${escapeHtml(label)} gains from this?"></textarea>
        </div>`;

      block.innerHTML = html;
      childReflectionsList.appendChild(block);
    });

    // Restore previously typed values where keys still match
    childReflectionsList.querySelectorAll('textarea, input').forEach((el) => {
      if (existingValues[el.dataset.key] !== undefined) {
        el.value = existingValues[el.dataset.key];
      }
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Start with one child row
  addChildRow();

  /* ============================================================
     Validation helpers
     ============================================================ */
  function setFieldError(fieldEl, message) {
    fieldEl.classList.add('error');
    const msgEl = fieldEl.querySelector('.error-msg');
    if (msgEl) msgEl.textContent = '⚠ ' + message;
  }

  function clearFieldError(fieldEl) {
    if (!fieldEl) return;
    fieldEl.classList.remove('error');
    const msgEl = fieldEl.querySelector('.error-msg');
    if (msgEl) msgEl.textContent = '';
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9+\-\s()]{7,16}$/;

  function validateTextField(id, message) {
    const el = document.getElementById(id);
    const field = el.closest('.field');
    if (!el.value.trim()) {
      setFieldError(field, message);
      return false;
    }
    clearFieldError(field);
    return true;
  }

  // Live-clear errors as the user types
  document.querySelectorAll('.field .input, .field .textarea').forEach((el) => {
    el.addEventListener('input', () => clearFieldError(el.closest('.field')));
  });

  /* ============================================================
     File upload — drag & drop, preview, progress
     ============================================================ */
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const uploadPreview = document.getElementById('uploadPreview');
  const previewIcon = document.getElementById('previewIcon');
  const previewName = document.getElementById('previewName');
  const previewSize = document.getElementById('previewSize');
  const progressFill = document.getElementById('progressFill');
  const removeFileBtn = document.getElementById('removeFileBtn');
  const fileError = document.getElementById('fileError');

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
  const MAX_SIZE = 10 * 1024 * 1024; // 10MB
  let currentFile = null;

  uploadZone.addEventListener('click', () => fileInput.click());
  uploadZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    uploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      uploadZone.classList.add('dragover');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    uploadZone.addEventListener(evt, (e) => {
      e.preventDefault();
      uploadZone.classList.remove('dragover');
    });
  });
  uploadZone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  });

  function handleFile(file) {
    fileError.textContent = '';
    if (!ALLOWED_TYPES.includes(file.type)) {
      fileError.textContent = '⚠ Only JPG, PNG or PDF files are allowed.';
      return;
    }
    if (file.size > MAX_SIZE) {
      fileError.textContent = '⚠ File is too large — maximum size is 10 MB.';
      return;
    }
    currentFile = file;
    previewName.textContent = file.name;
    previewSize.textContent = formatBytes(file.size);
    progressFill.style.width = '0%';

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        previewIcon.innerHTML = `<img src="${ev.target.result}" alt="Receipt preview" style="width:100%;height:100%;object-fit:cover;border-radius:12px;">`;
      };
      reader.readAsDataURL(file);
    } else {
      previewIcon.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`;
    }

    uploadPreview.classList.add('show');
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  removeFileBtn.addEventListener('click', () => {
    currentFile = null;
    fileInput.value = '';
    uploadPreview.classList.remove('show');
    progressFill.style.width = '0%';
  });

  /* ============================================================
     Payment copy buttons
     ============================================================ */
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        // Fallback for environments without clipboard API
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      btn.classList.add('copied');
      showToast('Copied to clipboard');
      setTimeout(() => btn.classList.remove('copied'), 1500);
    });
  });

  /* ============================================================
     Button ripple effect
     ============================================================ */
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('click', function (e) {
      const rect = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size = Math.max(rect.width, rect.height);
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
      btn.style.position = 'relative';
      btn.style.overflow = 'hidden';
      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 700);
    });
  });

  /* ============================================================
     Form submission
     ============================================================ */
  const form = document.getElementById('registrationForm');
  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = document.getElementById('submitLabel');
  const submitSpinner = document.getElementById('submitSpinner');
  const successPanel = document.getElementById('successPanel');

  function validateForm() {
    let valid = true;

    const requiredTextFields = [
      ['parentName', 'Please enter the parent name.'],
      ['city', 'Please enter your city.'],
      ['country', 'Please enter your country.'],
      ['whatsapp', 'Please enter a WhatsApp number.'],
      ['email', 'Please enter an email address.'],
      ['motherChallenge', 'This field is required.'],
      ['homeschoolChallenge', 'This field is required.'],
      ['fears', 'This field is required.'],
      ['question1', 'Please share at least one question.'],
      ['sessionExpectations', 'This field is required.'],
      ['weakness', 'This field is required.'],
      ['strength', 'This field is required.'],
    ];

    requiredTextFields.forEach(([id, msg]) => {
      if (!validateTextField(id, msg)) valid = false;
    });

    // Email format
    const emailEl = document.getElementById('email');
    if (emailEl.value.trim() && !emailRegex.test(emailEl.value.trim())) {
      setFieldError(emailEl.closest('.field'), 'Please enter a valid email address.');
      valid = false;
    }

    // Phone format
    const whatsappEl = document.getElementById('whatsapp');
    if (whatsappEl.value.trim() && !phoneRegex.test(whatsappEl.value.trim())) {
      setFieldError(whatsappEl.closest('.field'), 'Please enter a valid phone number.');
      valid = false;
    }

    // Preferred language
    const langChecked = document.querySelector('input[name="language"]:checked');
    if (!langChecked) {
      setFieldError(document.querySelector('[data-field="language"]'), 'Please select a preferred language.');
      valid = false;
    } else {
      clearFieldError(document.querySelector('[data-field="language"]'));
    }

    // Children
    const children = getChildren();
    let childrenValid = true;
    children.forEach((c) => {
      const nameField = c.row.querySelector('[data-role="childName"]').closest('.field');
      const ageField = c.row.querySelector('[data-role="childAge"]').closest('.field');
      if (!c.name) { setFieldError(nameField, 'Required'); childrenValid = false; } else clearFieldError(nameField);
      if (c.age === '') { setFieldError(ageField, 'Required'); childrenValid = false; } else clearFieldError(ageField);
    });
    if (!childrenValid) {
      childrenError.textContent = '⚠ Please complete each child\u2019s name and age.';
      valid = false;
    } else {
      childrenError.textContent = '';
    }

    // File
    if (!currentFile) {
      fileError.textContent = '⚠ Please upload your payment receipt.';
      valid = false;
    } else {
      fileError.textContent = '';
    }

    return valid;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast('Please fix the highlighted fields', 'error');
      const firstError = form.querySelector('.field.error, #childrenError:not(:empty), #fileError:not(:empty)');
      if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const children = getChildren();
    const childStrengths = {};
    const childExpectations = {};
    childReflectionsList.querySelectorAll('[data-role="childStrength"]').forEach((el) => {
      childStrengths[el.dataset.key] = el.value.trim();
    });
    childReflectionsList.querySelectorAll('[data-role="childExpectation"]').forEach((el) => {
      childExpectations[el.dataset.key] = el.value.trim();
    });

    const fd = new FormData();
    fd.append('parentName', document.getElementById('parentName').value.trim());
    fd.append('city', document.getElementById('city').value.trim());
    fd.append('country', document.getElementById('country').value.trim());
    fd.append('whatsapp', document.getElementById('whatsapp').value.trim());
    fd.append('email', document.getElementById('email').value.trim());
    fd.append('preferredLanguage', document.querySelector('input[name="language"]:checked').value);
    fd.append('motherChallenge', document.getElementById('motherChallenge').value.trim());
    fd.append('homeschoolChallenge', document.getElementById('homeschoolChallenge').value.trim());
    fd.append('fears', document.getElementById('fears').value.trim());
    fd.append('question1', document.getElementById('question1').value.trim());
    fd.append('question2', document.getElementById('question2').value.trim());
    fd.append('question3', document.getElementById('question3').value.trim());
    fd.append('sessionExpectations', document.getElementById('sessionExpectations').value.trim());
    fd.append('weakness', document.getElementById('weakness').value.trim());
    fd.append('strength', document.getElementById('strength').value.trim());
    fd.append('children', JSON.stringify(children.map((c) => ({ name: c.name, age: c.age }))));
    fd.append('childStrengths', JSON.stringify(childStrengths));
    fd.append('childExpectations', JSON.stringify(childExpectations));
    fd.append('receipt', currentFile);

    submitBtn.disabled = true;
    submitLabel.textContent = 'Submitting...';
    submitSpinner.style.display = 'inline-block';

    const xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE_URL + '/api/register', true);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        progressFill.style.width = pct + '%';
      }
    });

    xhr.onload = () => {
      submitBtn.disabled = false;
      submitLabel.textContent = 'Submit Registration';
      submitSpinner.style.display = 'none';

      if (xhr.status >= 200 && xhr.status < 300) {
        form.querySelectorAll('section.glass-card').forEach((s) => {
          if (s.id !== 'successPanel') s.style.display = 'none';
        });
        successPanel.classList.add('show');
        successPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        let msg = 'Something went wrong. Please try again.';
        try {
          const parsed = JSON.parse(xhr.responseText);
          if (parsed.message) msg = parsed.message;
        } catch (e) {}
        showToast(msg, 'error');
      }
    };

    xhr.onerror = () => {
      submitBtn.disabled = false;
      submitLabel.textContent = 'Submit Registration';
      submitSpinner.style.display = 'none';
      showToast('Network error — please check your connection and try again.', 'error');
    };

    xhr.send(fd);
  });
})();
