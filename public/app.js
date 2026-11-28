const form = document.getElementById('profileForm');
const previewBtn = document.getElementById('previewBtn');
const submitBtn = document.getElementById('submitBtn');
const clearFormBtn = document.getElementById('clearFormBtn');
const editModeBanner = document.getElementById('editModeBanner');
const editModeLabel = document.getElementById('editModeLabel');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const copyHtmlBtn = document.getElementById('copyHtmlBtn');
const downloadPngBtn = document.getElementById('downloadPngBtn');
const downloadSvgBtn = document.getElementById('downloadSvgBtn');
const shareCardLink = document.getElementById('shareCardLink');
const previewContainer = document.getElementById('previewContainer');
const savedGallery = document.getElementById('savedGallery');
const savedCountBadge = document.getElementById('savedCountBadge');
const gallerySearchInput = document.getElementById('gallerySearchInput');
const formFeedback = document.getElementById('formFeedback');
const uiModeToggle = document.getElementById('uiModeToggle');
const uiModeLabel = document.getElementById('uiModeLabel');

const UI_MODE_KEY = 'profileStudioMode';
const savedProfilesMap = new Map();
let activeAvatarSvg = '';
let activeAvatarHandle = '@user-profile';
let editingProfileId = null;

function syncUiModeLabel() {
  if (!uiModeLabel) return;
  const isLight = document.documentElement.getAttribute('data-ui-mode') === 'light';
  uiModeLabel.textContent = isLight ? 'Dark Carbon' : 'Light Editorial';
}

syncUiModeLabel();

if (uiModeToggle) {
  uiModeToggle.addEventListener('click', () => {
    const isCurrentlyLight = document.documentElement.getAttribute('data-ui-mode') === 'light';
    const nextMode = isCurrentlyLight ? 'dark' : 'light';

    if (nextMode === 'light') {
      document.documentElement.setAttribute('data-ui-mode', 'light');
    } else {
      document.documentElement.removeAttribute('data-ui-mode');
    }

    try {
      localStorage.setItem(UI_MODE_KEY, nextMode);
    } catch {
      // Ignore storage errors in restricted environments
    }

    syncUiModeLabel();
  });
}

function captureActiveSvgFromPreview() {
  if (!previewContainer) return;
  const svgEl = previewContainer.querySelector('.card-avatar-svg svg');
  if (svgEl) {
    activeAvatarSvg = svgEl.outerHTML;
  }
  const handleEl = previewContainer.querySelector('.card-handle');
  if (handleEl && handleEl.textContent.trim()) {
    activeAvatarHandle = handleEl.textContent.trim();
  }
}

captureActiveSvgFromPreview();

function collectFormPayload() {
  const formData = new FormData(form);
  return {
    name: formData.get('name') || '',
    role: formData.get('role') || '',
    bio: formData.get('bio') || '',
    skills: formData.get('skills') || '',
    github: formData.get('github') || '',
    linkedin: formData.get('linkedin') || '',
    twitter: formData.get('twitter') || '',
    website: formData.get('website') || '',
    avatarStyle: formData.get('avatarStyle') || 'monogram',
    accentColor: formData.get('accentColor') || '#D97706',
    avatarUrl: formData.get('avatarUrl') || '',
    cardPreset: formData.get('cardPreset') || 'editorial',
    status: formData.get('status') || ''
  };
}

function resetFormToDefaults() {
  if (!form) return;

  const clearNames = ['name', 'role', 'bio', 'skills', 'github', 'linkedin', 'twitter', 'website', 'avatarUrl'];
  for (const fieldName of clearNames) {
    const el = form.elements.namedItem(fieldName);
    if (el) el.value = '';
  }

  const statusSelect = form.elements.namedItem('status');
  if (statusSelect) statusSelect.value = '';

  const checkRadio = (name, value) => {
    const radios = form.querySelectorAll(`input[name="${name}"]`);
    for (const radio of radios) {
      radio.checked = radio.value.toLowerCase() === String(value).toLowerCase();
    }
  };

  checkRadio('avatarStyle', 'monogram');
  checkRadio('accentColor', '#D97706');
  checkRadio('cardPreset', 'editorial');
}

function populateFormForEdit(profile) {
  if (!form || !profile) return;

  const setVal = (name, val) => {
    const el = form.elements.namedItem(name);
    if (el) el.value = val ?? '';
  };

  setVal('name', profile.name || '');
  setVal('role', profile.role || '');
  setVal('bio', profile.bio || '');
  setVal('skills', Array.isArray(profile.skills) ? profile.skills.join(', ') : '');
  setVal('avatarUrl', profile.avatarUrl || '');
  setVal('status', profile.status || '');

  const socialMap = { GitHub: '', LinkedIn: '', X: '', Website: '' };
  for (const link of profile.socialLinks || []) {
    if (link.platform === 'GitHub' && !socialMap.GitHub) socialMap.GitHub = link.url;
    else if (link.platform === 'LinkedIn' && !socialMap.LinkedIn) socialMap.LinkedIn = link.url;
    else if (link.platform === 'X' && !socialMap.X) socialMap.X = link.url;
    else if (!socialMap.Website) socialMap.Website = link.url;
  }
  setVal('github', socialMap.GitHub);
  setVal('linkedin', socialMap.LinkedIn);
  setVal('twitter', socialMap.X);
  setVal('website', socialMap.Website);

  const checkRadio = (name, value) => {
    const radios = form.querySelectorAll(`input[name="${name}"]`);
    for (const radio of radios) {
      radio.checked = radio.value.toLowerCase() === String(value || '').toLowerCase();
    }
  };

  checkRadio('avatarStyle', profile.avatarStyle || 'monogram');
  checkRadio('accentColor', profile.accentColor || '#D97706');
  checkRadio('cardPreset', profile.cardPreset || 'editorial');
}

function enterEditMode(profile) {
  if (!profile) return;
  editingProfileId = profile.id;
  populateFormForEdit(profile);
  clearFeedback();

  if (editModeLabel) {
    editModeLabel.textContent = `Editing Profile: ${profile.name}`;
  }
  if (editModeBanner) {
    editModeBanner.hidden = false;
  }
  if (submitBtn) {
    submitBtn.textContent = 'Update Profile Card';
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function exitEditMode({ resetForm = false } = {}) {
  editingProfileId = null;
  if (editModeBanner) {
    editModeBanner.hidden = true;
  }
  if (submitBtn) {
    submitBtn.textContent = 'Save & Generate Card';
  }
  if (resetForm) {
    resetFormToDefaults();
  }
}

function showFeedback(type, messages) {
  const list = Array.isArray(messages) ? messages : [messages];
  const cls = type === 'error' ? 'alert alert-error' : 'alert alert-success';
  formFeedback.innerHTML = `<div class="${cls}">${list
    .map((msg) => `<p>${escapeClientHtml(msg)}</p>`)
    .join('')}</div>`;
}

function clearFeedback() {
  formFeedback.innerHTML = '';
}

function escapeClientHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyGalleryFilter() {
  if (!savedGallery || !gallerySearchInput) return;
  const query = gallerySearchInput.value.trim().toLowerCase();
  const cards = savedGallery.querySelectorAll('.profile-card[data-profile-id]');
  let visibleCount = 0;

  for (const card of cards) {
    const hay = card.getAttribute('data-search-text') || '';
    const match = !query || hay.includes(query);
    card.style.display = match ? '' : 'none';
    if (match) visibleCount += 1;
  }

  let emptyFilterNotice = savedGallery.querySelector('.gallery-filter-empty');
  if (cards.length > 0 && visibleCount === 0) {
    if (!emptyFilterNotice) {
      emptyFilterNotice = document.createElement('div');
      emptyFilterNotice.className = 'gallery-empty gallery-filter-empty';
      emptyFilterNotice.textContent = 'No saved cards match that search query.';
      savedGallery.appendChild(emptyFilterNotice);
    }
  } else if (emptyFilterNotice) {
    emptyFilterNotice.remove();
  }
}

async function refreshGallery() {
  const response = await fetch('/profiles');
  const data = await response.json();
  if (!data.success) return;

  savedProfilesMap.clear();
  for (const item of data.profiles) {
    savedProfilesMap.set(String(item.id), item);
  }

  if (savedCountBadge) {
    savedCountBadge.textContent = `${data.profiles.length} Saved Cards`;
  }

  if (!savedGallery) return;

  if (data.profiles.length === 0) {
    savedGallery.innerHTML =
      '<div class="gallery-empty">No saved profile cards yet. Fill out the studio form above and click <strong>Save &amp; Generate Card</strong> to store your first card.</div>';
    return;
  }

  savedGallery.innerHTML = `<div class="gallery-grid">${data.profiles
    .map((item) => item.cardHtml)
    .join('')}</div>`;
  applyGalleryFilter();
}

async function requestServerPreview() {
  const payload = collectFormPayload();
  if (!payload.name.trim() || !payload.bio.trim()) {
    showFeedback('error', 'Please enter both Full Name and Bio to preview the server-rendered card.');
    return;
  }

  clearFeedback();
  const response = await fetch('/api/preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await response.json();

  if (!response.ok || !data.success) {
    showFeedback('error', data.errors || 'Could not generate preview.');
    return;
  }

  previewContainer.innerHTML = data.cardHtml;
  activeAvatarSvg = data.profile.avatarSvg || '';
  activeAvatarHandle = data.profile.handle || '@user-profile';
  shareCardLink.hidden = true;
}

if (previewBtn) {
  previewBtn.addEventListener('click', requestServerPreview);
}

if (clearFormBtn) {
  clearFormBtn.addEventListener('click', () => {
    exitEditMode({ resetForm: true });
    clearFeedback();
  });
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener('click', () => {
    exitEditMode({ resetForm: true });
    clearFeedback();
  });
}

if (form) {
  form.addEventListener('change', (event) => {
    const targetName = event.target?.name;
    if (
      targetName === 'avatarStyle' ||
      targetName === 'accentColor' ||
      targetName === 'cardPreset' ||
      targetName === 'status'
    ) {
      const payload = collectFormPayload();
      if (payload.name.trim() && payload.bio.trim()) {
        requestServerPreview();
      }
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFeedback();

    const payload = collectFormPayload();
    const isEditing = editingProfileId !== null && editingProfileId !== undefined;
    const endpoint = isEditing
      ? `/profiles/${encodeURIComponent(editingProfileId)}`
      : '/profiles';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        showFeedback('error', data.errors || data.message || 'Failed to save profile card.');
        return;
      }

      previewContainer.innerHTML = data.cardHtml;
      previewContainer.setAttribute('data-avatar-handle', data.profile.handle || '@user-profile');
      activeAvatarSvg = data.avatarSvg || data.profile.avatarSvg || '';
      activeAvatarHandle = data.profile.handle || '@user-profile';
      shareCardLink.href = `/profiles/${data.profile.id}`;
      shareCardLink.hidden = false;
      showFeedback(
        'success',
        isEditing
          ? `Updated profile card for ${data.profile.name}.`
          : `Saved profile card for ${data.profile.name} to your studio archive.`
      );

      exitEditMode({ resetForm: true });
      await refreshGallery();
    } catch {
      showFeedback('error', 'Network error while generating profile card.');
    }
  });
}

if (copyHtmlBtn) {
  copyHtmlBtn.addEventListener('click', async () => {
    const html = previewContainer.innerHTML.trim();
    if (!html) return;

    try {
      await navigator.clipboard.writeText(html);
      const original = copyHtmlBtn.textContent;
      copyHtmlBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyHtmlBtn.textContent = original;
      }, 1500);
    } catch {
      showFeedback('error', 'Clipboard access was blocked by the browser.');
    }
  });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

if (downloadSvgBtn) {
  downloadSvgBtn.addEventListener('click', () => {
    captureActiveSvgFromPreview();
    if (!activeAvatarSvg) {
      showFeedback('error', 'No SVG avatar available to download.');
      return;
    }
    const slug = activeAvatarHandle.replace(/^@/, '') || 'avatar';
    const blob = new Blob([activeAvatarSvg], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `${slug}-avatar.svg`);
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const paragraphs = String(text || '').split('\n');
  const lines = [];
  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function loadSvgImage(svgMarkup) {
  return new Promise((resolve) => {
    if (!svgMarkup) {
      resolve(null);
      return;
    }
    const img = new Image();
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

async function exportActiveCardPng() {
  const card = previewContainer?.querySelector('.profile-card');
  if (!card) return;

  captureActiveSvgFromPreview();
  const isLight = document.documentElement.getAttribute('data-ui-mode') === 'light';
  const cardStyle = getComputedStyle(card);
  const bgColor = isLight ? '#FFFFFF' : '#141416';
  const borderColor = isLight ? '#E4E0D8' : '#262628';
  const pillBg = isLight ? '#F3F0EA' : '#1F1F23';
  const pillBorder = isLight ? '#DDD7CB' : '#323236';
  const textPrimary = isLight ? '#18181B' : '#F5F5F4';
  const textSecondary = isLight ? '#52525B' : '#A1A1AA';
  const accentHex = cardStyle.getPropertyValue('--card-accent-hex').trim() || '#D97706';
  const bannerBg = cardStyle.getPropertyValue('--card-banner-bg').trim() || '#19191C';

  const name = card.querySelector('.card-identity h2')?.textContent?.trim() || 'User Profile';
  const handle = card.querySelector('.card-handle')?.textContent?.trim() || '@user';
  const role = card.querySelector('.card-role')?.textContent?.trim() || '';
  const statusText = card.querySelector('.status-pill')?.textContent?.trim() || '';
  const bioText = card.querySelector('.card-bio')?.innerText?.trim() || '';
  const skills = Array.from(card.querySelectorAll('.skill-pill')).map((el) => el.textContent.trim());
  const socials = Array.from(card.querySelectorAll('.social-pill')).map((el) => el.textContent.replace(/\s+/g, ' ').trim());

  const width = 440;
  const padX = 28;
  const contentWidth = width - padX * 2;
  const probeCanvas = document.createElement('canvas');
  const probeCtx = probeCanvas.getContext('2d');
  probeCtx.font = '14px Inter, system-ui, sans-serif';
  const bioLines = wrapCanvasLines(probeCtx, bioText, contentWidth);

  const skillRows = Math.max(1, Math.ceil(skills.length / 3));
  const socialRows = Math.max(1, Math.ceil(socials.length / 2));
  const height = 250 + bioLines.length * 22 + (statusText ? 34 : 0) + (role ? 22 : 0) + skillRows * 34 + socialRows * 36 + 50;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // Outer card background
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 16);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Clip interior for header banner
  ctx.save();
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 16);
  ctx.clip();

  ctx.fillStyle = bannerBg;
  ctx.fillRect(0, 0, width, 86);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 84, width, 3);
  ctx.restore();

  // Avatar
  const avatarImg = await loadSvgImage(activeAvatarSvg);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, 86, 46, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = borderColor;
  ctx.stroke();
  ctx.clip();
  if (avatarImg) {
    ctx.drawImage(avatarImg, width / 2 - 42, 44, 84, 84);
  }
  ctx.restore();

  let y = 156;
  ctx.textAlign = 'center';
  ctx.fillStyle = textPrimary;
  ctx.font = '700 22px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(name, width / 2, y);

  y += 22;
  ctx.fillStyle = accentHex;
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText(handle, width / 2, y);

  if (role) {
    y += 20;
    ctx.fillStyle = textSecondary;
    ctx.font = '400 13px Inter, sans-serif';
    ctx.fillText(role, width / 2, y);
  }

  if (statusText) {
    y += 28;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const sw = ctx.measureText(statusText).width + 26;
    drawRoundedRect(ctx, width / 2 - sw / 2, y - 15, sw, 22, 11);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = textPrimary;
    ctx.fillText(statusText, width / 2, y);
  }

  y += 28;
  ctx.fillStyle = textPrimary;
  ctx.font = '400 14px Inter, sans-serif';
  for (const line of bioLines) {
    ctx.fillText(line, width / 2, y);
    y += 21;
  }

  y += 12;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  ctx.stroke();

  y += 22;
  ctx.textAlign = 'left';
  ctx.fillStyle = textSecondary;
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('SKILLS', padX, y);

  y += 14;
  let px = padX;
  ctx.font = '500 11.5px "JetBrains Mono", monospace';
  for (const skill of skills) {
    const pw = ctx.measureText(skill).width + 18;
    if (px + pw > width - padX) {
      px = padX;
      y += 30;
    }
    drawRoundedRect(ctx, px, y, pw, 24, 6);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = pillBorder;
    ctx.stroke();
    ctx.fillStyle = textPrimary;
    ctx.fillText(skill, px + 9, y + 16);
    px += pw + 8;
  }

  y += 42;
  ctx.strokeStyle = borderColor;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(width, y);
  ctx.stroke();

  y += 22;
  ctx.fillStyle = textSecondary;
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText('SOCIAL LINKS', padX, y);

  y += 14;
  px = padX;
  for (const social of socials) {
    const pw = Math.min(contentWidth, ctx.measureText(social).width + 20);
    if (px + pw > width - padX) {
      px = padX;
      y += 32;
    }
    drawRoundedRect(ctx, px, y, pw, 26, 7);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = pillBorder;
    ctx.stroke();
    ctx.fillStyle = textPrimary;
    ctx.fillText(social, px + 10, y + 17);
    px += pw + 8;
  }

  const slug = handle.replace(/^@/, '') || 'profile-card';
  canvas.toBlob((blob) => {
    if (blob) triggerBlobDownload(blob, `${slug}-card.png`);
  }, 'image/png');
}

if (downloadPngBtn) {
  downloadPngBtn.addEventListener('click', () => {
    exportActiveCardPng().catch(() => {
      showFeedback('error', 'Could not export PNG in this browser.');
    });
  });
}

if (gallerySearchInput) {
  gallerySearchInput.addEventListener('input', applyGalleryFilter);
}

async function resolveProfileRecord(id) {
  let item = savedProfilesMap.get(String(id));
  if (!item) {
    await refreshGallery();
    item = savedProfilesMap.get(String(id));
  }

  if (!item) {
    const res = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.success || !data.profile) return null;
    return {
      ...data.profile,
      previewHtml: data.cardHtml
    };
  }

  return item;
}

async function loadSavedProfileIntoPreview(id) {
  const item = await resolveProfileRecord(id);
  if (!item) return;

  const previewHtml = item.previewHtml || item.cardHtml;
  previewContainer.innerHTML = previewHtml;
  previewContainer.setAttribute('data-avatar-handle', item.handle || '@user-profile');
  activeAvatarSvg = item.avatarSvg || '';
  activeAvatarHandle = item.handle || '@user-profile';
  captureActiveSvgFromPreview();

  if (shareCardLink) {
    shareCardLink.href = `/profiles/${item.id}`;
    shareCardLink.hidden = false;
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

if (savedGallery) {
  savedGallery.addEventListener('click', async (event) => {
    const deleteBtn = event.target.closest('[data-delete-id]');
    if (deleteBtn) {
      const id = deleteBtn.getAttribute('data-delete-id');
      if (!id) return;

      const response = await fetch(`/profiles/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await response.json();

      if (response.ok && data.success) {
        if (editingProfileId !== null && String(editingProfileId) === String(id)) {
          exitEditMode({ resetForm: true });
        }
        await refreshGallery();
      }
      return;
    }

    const editBtn = event.target.closest('[data-edit-id]');
    if (editBtn) {
      const id = editBtn.getAttribute('data-edit-id');
      if (!id) return;
      const item = await resolveProfileRecord(id);
      if (item) {
        enterEditMode(item);
      }
      return;
    }

    if (event.target.closest('a')) return;

    const selectBtn = event.target.closest('[data-select-id]');
    const cardEl = event.target.closest('.profile-card[data-profile-id]');
    const targetId = selectBtn?.getAttribute('data-select-id') || cardEl?.getAttribute('data-profile-id');
    if (targetId) {
      await loadSavedProfileIntoPreview(targetId);
    }
  });
}

if (savedGallery && document.getElementById('profileForm')) {
  refreshGallery().catch(() => {});
}
