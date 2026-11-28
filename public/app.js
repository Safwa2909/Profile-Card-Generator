const form = document.getElementById('profileForm');
const previewBtn = document.getElementById('previewBtn');
const copyHtmlBtn = document.getElementById('copyHtmlBtn');
const shareCardLink = document.getElementById('shareCardLink');
const previewContainer = document.getElementById('previewContainer');
const savedGallery = document.getElementById('savedGallery');
const savedCountBadge = document.getElementById('savedCountBadge');
const formFeedback = document.getElementById('formFeedback');
const uiModeToggle = document.getElementById('uiModeToggle');
const uiModeLabel = document.getElementById('uiModeLabel');

const UI_MODE_KEY = 'profileStudioMode';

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
      // Ignore storage failures in restricted contexts
    }

    syncUiModeLabel();
  });
}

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
    avatarUrl: formData.get('avatarUrl') || '',
    theme: formData.get('theme') || 'carbon'
  };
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

async function refreshGallery() {
  const response = await fetch('/api/profiles');
  const data = await response.json();
  if (!data.success) return;

  savedCountBadge.textContent = `${data.profiles.length} Saved Cards`;

  if (data.profiles.length === 0) {
    savedGallery.innerHTML =
      '<div class="gallery-empty">No saved profile cards yet. Fill out the studio form above and click <strong>Save &amp; Generate Card</strong> to store your first card.</div>';
    return;
  }

  savedGallery.innerHTML = `<div class="gallery-grid">${data.profiles
    .map((item) => item.cardHtml)
    .join('')}</div>`;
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
  shareCardLink.hidden = true;
}

if (previewBtn) {
  previewBtn.addEventListener('click', requestServerPreview);
}

if (form) {
  form.addEventListener('change', (event) => {
    if (event.target && event.target.name === 'theme') {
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
    try {
      const response = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        showFeedback('error', data.errors || 'Failed to save profile card.');
        return;
      }

      previewContainer.innerHTML = data.cardHtml;
      shareCardLink.href = `/profiles/${data.profile.id}`;
      shareCardLink.hidden = false;
      showFeedback('success', `Saved card #${data.profile.id} (${data.profile.name}) to your studio archive.`);

      await refreshGallery();
    } catch (error) {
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

if (savedGallery) {
  savedGallery.addEventListener('click', async (event) => {
    const deleteBtn = event.target.closest('[data-delete-id]');
    if (!deleteBtn) return;

    const id = deleteBtn.getAttribute('data-delete-id');
    if (!id) return;

    const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    const data = await response.json();

    if (response.ok && data.success) {
      await refreshGallery();
    }
  });
}
