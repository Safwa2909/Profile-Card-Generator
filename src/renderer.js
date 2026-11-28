const { THEMES, escapeHtml, resolveTheme, generateAvatarSvg } = require('./profileProcessor');

const THEME_INIT_SCRIPT = `<script>(function(){try{if(localStorage.getItem('profileStudioMode')==='light'){document.documentElement.setAttribute('data-ui-mode','light');}}catch(e){}})();</script>`;

const GOOGLE_FONTS_HEAD = `
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
  ${THEME_INIT_SCRIPT}`;

function renderSocialIcon(platform) {
  switch (platform) {
    case 'GitHub':
      return `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>`;
    case 'LinkedIn':
      return `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>`;
    case 'X':
      return `<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>`;
  }
}

function renderAvatarMarkup(profile) {
  const svgBase64 = Buffer.from(profile.avatarSvg, 'utf8').toString('base64');
  const fallbackUri = `data:image/svg+xml;base64,${svgBase64}`;

  if (profile.avatarUrl) {
    return `<img class="card-avatar-img" src="${escapeHtml(profile.avatarUrl)}" alt="${escapeHtml(profile.name)} avatar" onerror="this.onerror=null;this.src='${fallbackUri}';">`;
  }

  return `<div class="card-avatar-svg">${profile.avatarSvg}</div>`;
}

function renderProfileCardHtml(profile, { isPreview = false, showActions = true } = {}) {
  const themeKey = resolveTheme(profile.theme);
  const theme = THEMES[themeKey];
  const bioHtml = escapeHtml(profile.bio).replace(/\n/g, '<br>');

  const skillsHtml = profile.skills && profile.skills.length > 0
    ? `<div class="card-skills">${profile.skills
        .map((skill) => `<span class="skill-pill">${escapeHtml(skill)}</span>`)
        .join('')}</div>`
    : `<p class="empty-muted">No skills added yet</p>`;

  const socialHtml = profile.socialLinks && profile.socialLinks.length > 0
    ? `<div class="card-socials">${profile.socialLinks
        .map(
          (link) =>
            `<a class="social-pill" href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(link.platform)}: ${escapeHtml(link.url)}">` +
            `${renderSocialIcon(link.platform)}` +
            `<span>${escapeHtml(link.platform)}</span>` +
            `<small>${escapeHtml(link.handle)}</small>` +
            `</a>`
        )
        .join('')}</div>`
    : `<p class="empty-muted">No social links added yet</p>`;

  const statusBadge = isPreview
    ? `<span class="card-badge preview-badge">LIVE PREVIEW</span>`
    : `<span class="card-badge saved-badge">CARD #${escapeHtml(profile.id)}</span>`;

  const actionLinks = !isPreview && profile.id && showActions
    ? `<div class="card-footer-actions">
        <a class="card-link-btn" href="/profiles/${escapeHtml(profile.id)}">Open Card &rarr;</a>
        <button type="button" class="card-delete-btn" data-delete-id="${escapeHtml(profile.id)}">Delete</button>
      </div>`
    : '';

  const styleVars = [
    `--card-banner-bg: ${theme.bannerBg}`,
    `--card-banner-accent: ${theme.bannerAccent}`,
    `--card-accent: ${theme.accentColor}`,
    `--card-accent-light: ${theme.accentTextLight}`
  ].join('; ');

  return `
<article class="profile-card" data-theme="${escapeHtml(themeKey)}" style="${styleVars}">
  <div class="card-banner">
    <span class="card-theme-tag">${escapeHtml(theme.label.toUpperCase())}</span>
    ${statusBadge}
  </div>
  <div class="card-avatar-wrap">
    ${renderAvatarMarkup(profile)}
  </div>
  <div class="card-identity">
    <h2>${escapeHtml(profile.name)}</h2>
    <p class="card-handle">${escapeHtml(profile.handle)}</p>
    ${profile.role ? `<p class="card-role">${escapeHtml(profile.role)}</p>` : ''}
  </div>
  <p class="card-bio">${bioHtml}</p>
  <div class="card-meta-stats">
    <span>${escapeHtml(profile.bioWordCount ?? 0)} WORDS</span>
    <span class="meta-sep">/</span>
    <span>${escapeHtml((profile.skills || []).length)} SKILLS</span>
    <span class="meta-sep">/</span>
    <span>${escapeHtml((profile.socialLinks || []).length)} LINKS</span>
  </div>
  <div class="card-section">
    <h3>Skills</h3>
    ${skillsHtml}
  </div>
  <div class="card-section">
    <h3>Social Links</h3>
    ${socialHtml}
  </div>
  ${actionLinks}
</article>`.trim();
}

function renderDefaultSampleCard() {
  return renderProfileCardHtml(
    {
      name: 'Ada Lovelace',
      role: 'Principal Systems Architect',
      handle: '@ada-lovelace',
      initials: 'AL',
      bio: 'Designing resilient web tooling, crisp developer interfaces, and enduring software craft.',
      bioWordCount: 11,
      skills: ['Node.js', 'Express.js', 'SQLite', 'HTML', 'CSS'],
      socialLinks: [
        { platform: 'GitHub', url: 'https://github.com/ada-lovelace', handle: '@ada-lovelace' },
        { platform: 'LinkedIn', url: 'https://linkedin.com/in/ada-lovelace', handle: '/in/ada-lovelace' }
      ],
      avatarUrl: null,
      theme: 'carbon',
      avatarSvg: generateAvatarSvg({ initials: 'AL', theme: 'carbon' })
    },
    { isPreview: true, showActions: false }
  );
}

function renderThemeOptions(selectedTheme = 'carbon') {
  return Object.entries(THEMES)
    .map(([key, theme]) => {
      const checked = key === selectedTheme ? 'checked' : '';
      return `
        <label class="theme-option">
          <input type="radio" name="theme" value="${escapeHtml(key)}" ${checked}>
          <span class="theme-swatch" style="background: ${theme.bannerBg}; border-color: ${theme.bannerAccent};"></span>
          <span>${escapeHtml(theme.label)}</span>
        </label>`;
    })
    .join('');
}

function renderSavedGallery(profiles = []) {
  if (!profiles.length) {
    return `<div class="gallery-empty">No saved profile cards yet. Fill out the studio form above and click <strong>Save &amp; Generate Card</strong> to store your first card.</div>`;
  }

  return `<div class="gallery-grid">${profiles
    .map((profile) => renderProfileCardHtml(profile, { isPreview: false, showActions: true }))
    .join('')}</div>`;
}

function renderUiModeToggle() {
  return `
    <button type="button" id="uiModeToggle" class="mode-toggle" aria-label="Toggle Light Editorial Mode">
      <span class="mode-dot"></span>
      <span id="uiModeLabel">Light Editorial</span>
    </button>`;
}

function renderHomePage({
  profiles = [],
  currentCardHtml = '',
  currentProfile = null,
  formValues = {},
  errors = [],
  notice = ''
} = {}) {
  const previewCardHtml = currentCardHtml || renderDefaultSampleCard();
  const selectedTheme = resolveTheme(formValues.theme);

  const errorBanner = errors.length
    ? `<div class="alert alert-error" role="alert">${errors.map((err) => `<p>${escapeHtml(err)}</p>`).join('')}</div>`
    : '';

  const noticeBanner = notice
    ? `<div class="alert alert-success" role="status"><p>${escapeHtml(notice)}</p></div>`
    : '';

  const shareLinkHref = currentProfile && currentProfile.id ? `/profiles/${escapeHtml(currentProfile.id)}` : '#';
  const shareLinkDisabled = currentProfile && currentProfile.id ? '' : 'hidden';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Profile Studio &mdash; User Profile Card Generator</title>
  ${GOOGLE_FONTS_HEAD}
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="page-shell">
    <header class="hero-header">
      <div>
        <span class="eyebrow">PROFILE STUDIO &bull; DYNAMIC CARD BUILDER</span>
        <h1>User Profile Card Generator</h1>
        <p class="subtitle">Compose profile details once. Normalize handles, skills, and links on the server to render bespoke HTML cards with matching vector avatars.</p>
      </div>
      <div class="header-controls">
        ${renderUiModeToggle()}
        <div class="db-pill" id="savedCountBadge">${escapeHtml(profiles.length)} Saved Cards</div>
      </div>
    </header>

    <section class="workspace-grid">
      <div class="panel form-panel">
        <div class="panel-heading">
          <h2>Profile Details</h2>
          <p>Inputs are cleaned, formatted, and rendered server-side.</p>
        </div>

        <div id="formFeedback">
          ${errorBanner}
          ${noticeBanner}
        </div>

        <form id="profileForm" action="/generate" method="POST">
          <div class="form-row two-col">
            <div class="input-group">
              <label for="name">Full Name <span class="req">*</span></label>
              <input type="text" id="name" name="name" required placeholder="e.g. grace hopper" value="${escapeHtml(formValues.name || '')}">
            </div>

            <div class="input-group">
              <label for="role">Role / Headline</label>
              <input type="text" id="role" name="role" placeholder="e.g. product engineer" value="${escapeHtml(formValues.role || '')}">
            </div>
          </div>

          <div class="input-group">
            <label for="bio">Bio <span class="req">*</span></label>
            <textarea id="bio" name="bio" required placeholder="Tell people what you build, design, and care about...">${escapeHtml(formValues.bio || '')}</textarea>
          </div>

          <div class="input-group">
            <label for="skills">Skills <span class="hint">(comma-separated)</span></label>
            <input type="text" id="skills" name="skills" placeholder="e.g. node, express, sqlite, html, css, js" value="${escapeHtml(formValues.skills || '')}">
          </div>

          <div class="form-row two-col">
            <div class="input-group">
              <label for="github">GitHub URL or Username</label>
              <input type="text" id="github" name="github" placeholder="e.g. octocat or github.com/octocat" value="${escapeHtml(formValues.github || '')}">
            </div>

            <div class="input-group">
              <label for="linkedin">LinkedIn URL or Username</label>
              <input type="text" id="linkedin" name="linkedin" placeholder="e.g. linkedin.com/in/username" value="${escapeHtml(formValues.linkedin || '')}">
            </div>
          </div>

          <div class="form-row two-col">
            <div class="input-group">
              <label for="twitter">X / Twitter URL or Handle</label>
              <input type="text" id="twitter" name="twitter" placeholder="e.g. @username" value="${escapeHtml(formValues.twitter || '')}">
            </div>

            <div class="input-group">
              <label for="website">Portfolio / Website</label>
              <input type="text" id="website" name="website" placeholder="e.g. https://yourportfolio.dev" value="${escapeHtml(formValues.website || '')}">
            </div>
          </div>

          <div class="input-group">
            <label for="avatarUrl">Avatar Image URL <span class="hint">(optional &mdash; generates monogram SVG if empty)</span></label>
            <input type="text" id="avatarUrl" name="avatarUrl" placeholder="https://example.com/avatar.jpg" value="${escapeHtml(formValues.avatarUrl || '')}">
          </div>

          <div class="input-group">
            <label>Card &amp; Avatar Theme</label>
            <div class="theme-grid">
              ${renderThemeOptions(selectedTheme)}
            </div>
          </div>

          <div class="form-actions">
            <button type="button" id="previewBtn" class="btn-secondary">Preview Card &amp; Avatar</button>
            <button type="submit" id="submitBtn" class="btn-primary">Save &amp; Generate Card</button>
          </div>
        </form>
      </div>

      <div class="panel preview-panel">
        <div class="preview-toolbar">
          <div>
            <h2>Card Output</h2>
            <p class="preview-sub">Dynamic HTML card &amp; monogram avatar</p>
          </div>
          <div class="toolbar-buttons">
            <button type="button" id="copyHtmlBtn" class="btn-ghost">Copy HTML</button>
            <a id="shareCardLink" class="btn-ghost" href="${shareLinkHref}" ${shareLinkDisabled}>Open Page</a>
          </div>
        </div>

        <div id="previewContainer" class="preview-stage">
          ${previewCardHtml}
        </div>
      </div>
    </section>

    <section class="gallery-section panel">
      <div class="gallery-header">
        <div>
          <h2>Saved Profiles Archive</h2>
          <p>Previously generated cards stored in your workspace database.</p>
        </div>
      </div>
      <div id="savedGallery">
        ${renderSavedGallery(profiles)}
      </div>
    </section>
  </main>

  <script src="/app.js"></script>
</body>
</html>`;
}

function renderProfileDetailPage(profile) {
  const cardHtml = renderProfileCardHtml(profile, { isPreview: false, showActions: false });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(profile.name)} &mdash; Profile Studio</title>
  ${GOOGLE_FONTS_HEAD}
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="detail-shell">
    <div class="detail-topbar">
      <a href="/" class="btn-ghost">&larr; Back to Studio</a>
      <div class="header-controls">
        ${renderUiModeToggle()}
        <span class="db-pill">CARD #${escapeHtml(profile.id)}</span>
      </div>
    </div>
    <div class="detail-card-wrap">
      ${cardHtml}
    </div>
  </main>
  <script src="/app.js"></script>
</body>
</html>`;
}

function renderNotFoundPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Profile Not Found &mdash; Profile Studio</title>
  ${GOOGLE_FONTS_HEAD}
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <main class="detail-shell">
    <div class="panel not-found-panel">
      <h1>404 &mdash; Profile Not Found</h1>
      <p>The requested profile card does not exist or has been removed.</p>
      <a href="/" class="btn-primary inline-btn">Return to Studio</a>
    </div>
  </main>
</body>
</html>`;
}

module.exports = {
  renderProfileCardHtml,
  renderHomePage,
  renderProfileDetailPage,
  renderNotFoundPage
};
