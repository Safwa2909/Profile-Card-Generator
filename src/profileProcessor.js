const THEMES = {
  violet: {
    label: 'Violet Cyan',
    primary: '#8b5cf6',
    secondary: '#06b6d4',
    accentSoft: 'rgba(139, 92, 246, 0.22)'
  },
  emerald: {
    label: 'Emerald Teal',
    primary: '#10b981',
    secondary: '#0ea5e9',
    accentSoft: 'rgba(16, 185, 129, 0.22)'
  },
  sunset: {
    label: 'Sunset Amber',
    primary: '#f97316',
    secondary: '#ec4899',
    accentSoft: 'rgba(249, 115, 22, 0.22)'
  },
  rose: {
    label: 'Rose Indigo',
    primary: '#f43f5e',
    secondary: '#6366f1',
    accentSoft: 'rgba(244, 63, 94, 0.22)'
  },
  slate: {
    label: 'Midnight Slate',
    primary: '#64748b',
    secondary: '#38bdf8',
    accentSoft: 'rgba(100, 116, 139, 0.25)'
  }
};

const SKILL_CASING_MAP = {
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  node: 'Node.js',
  nodejs: 'Node.js',
  'node.js': 'Node.js',
  html: 'HTML',
  html5: 'HTML5',
  css: 'CSS',
  css3: 'CSS3',
  sql: 'SQL',
  sqlite: 'SQLite',
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  postgres: 'PostgreSQL',
  mongodb: 'MongoDB',
  react: 'React',
  reactjs: 'React',
  nextjs: 'Next.js',
  'next.js': 'Next.js',
  express: 'Express.js',
  expressjs: 'Express.js',
  'express.js': 'Express.js',
  python: 'Python',
  aws: 'AWS',
  gcp: 'GCP',
  docker: 'Docker',
  git: 'Git',
  github: 'GitHub',
  graphql: 'GraphQL',
  'ui/ux': 'UI/UX',
  ui: 'UI',
  ux: 'UX',
  rest: 'REST',
  api: 'API',
  'c++': 'C++',
  'c#': 'C#',
  tailwind: 'Tailwind CSS',
  tailwindcss: 'Tailwind CSS'
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeWhitespace(value) {
  return String(value ?? '').replace(/[ \t]+/g, ' ').trim();
}

function toTitleCase(value) {
  const cleaned = normalizeWhitespace(value);
  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((word) => {
      if (/^(II|III|IV|VI|VII|VIII|IX|X)$/i.test(word)) {
        return word.toUpperCase();
      }
      return word
        .split('-')
        .map((part) => {
          if (!part) return '';
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join('-');
    })
    .join(' ');
}

function extractInitials(displayName) {
  const words = normalizeWhitespace(displayName)
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'UP';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

function slugify(value) {
  const slug = String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'user-profile';
}

function normalizeName(rawName) {
  const cleaned = normalizeWhitespace(rawName);
  if (!cleaned) {
    return null;
  }

  const displayName = toTitleCase(cleaned).slice(0, 80);
  const initials = extractInitials(displayName);
  const handle = `@${slugify(displayName).slice(0, 32)}`;

  return { displayName, initials, handle };
}

function processBio(rawBio) {
  const normalized = String(rawBio ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 600);

  const words = normalized ? normalized.split(/\s+/).filter(Boolean) : [];

  return {
    bio: normalized,
    wordCount: words.length,
    charCount: normalized.length
  };
}

function formatSkillToken(token) {
  const cleaned = normalizeWhitespace(token).replace(/^#+/, '');
  if (!cleaned) return '';

  const mapped = SKILL_CASING_MAP[cleaned.toLowerCase()];
  if (mapped) return mapped;

  if (cleaned === cleaned.toLowerCase()) {
    return cleaned
      .split(' ')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  return cleaned;
}

function parseSkills(rawSkills) {
  const sourceList = Array.isArray(rawSkills)
    ? rawSkills
    : String(rawSkills ?? '').split(/[,;\n]+/);

  const seen = new Set();
  const skills = [];

  for (const rawItem of sourceList) {
    const formatted = formatSkillToken(rawItem).slice(0, 36);
    if (!formatted) continue;

    const dedupeKey = formatted.toLowerCase();
    if (seen.has(dedupeKey)) continue;

    seen.add(dedupeKey);
    skills.push(formatted);

    if (skills.length >= 12) break;
  }

  return skills;
}

function detectPlatform(hostname) {
  const host = hostname.toLowerCase().replace(/^www\./, '');

  if (host === 'github.com' || host.endsWith('.github.io')) return 'GitHub';
  if (host === 'linkedin.com' || host.endsWith('.linkedin.com')) return 'LinkedIn';
  if (host === 'x.com' || host === 'twitter.com') return 'X';
  if (host === 'instagram.com') return 'Instagram';
  if (host === 'youtube.com' || host === 'youtu.be') return 'YouTube';
  if (host === 'dribbble.com') return 'Dribbble';
  if (host === 'codepen.io') return 'CodePen';
  if (host === 'dev.to') return 'DEV';
  return 'Website';
}

function extractSocialHandle(urlObj, platform) {
  const pathParts = urlObj.pathname.split('/').filter(Boolean);
  const host = urlObj.hostname.replace(/^www\./, '');

  if (platform === 'GitHub' && pathParts.length > 0) {
    return `@${pathParts[0]}`;
  }
  if (platform === 'X' && pathParts.length > 0) {
    return `@${pathParts[0].replace(/^@/, '')}`;
  }
  if (platform === 'LinkedIn' && pathParts.length > 0) {
    if (pathParts[0] === 'in' && pathParts[1]) {
      return `/in/${pathParts[1]}`;
    }
    return `/${pathParts[0]}`;
  }
  if (platform === 'Instagram' && pathParts.length > 0) {
    return `@${pathParts[0].replace(/^@/, '')}`;
  }
  if (platform === 'CodePen' && pathParts.length > 0) {
    return `@${pathParts[0]}`;
  }
  if (pathParts.length > 0 && pathParts[0].length <= 24) {
    return `${host}/${pathParts[0]}`;
  }
  return host;
}

function normalizeSocialUrl(rawValue, hintPlatform = '') {
  const trimmed = normalizeWhitespace(rawValue);
  if (!trimmed) return null;

  let candidate = trimmed;

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    const cleanHandle = candidate.replace(/^@/, '');
    if (hintPlatform === 'GitHub' && !candidate.includes('.')) {
      candidate = `https://github.com/${cleanHandle}`;
    } else if (hintPlatform === 'LinkedIn' && !candidate.includes('.')) {
      candidate = cleanHandle.includes('/')
        ? `https://linkedin.com/${cleanHandle.replace(/^\/+/, '')}`
        : `https://linkedin.com/in/${cleanHandle}`;
    } else if (hintPlatform === 'X' && !candidate.includes('.')) {
      candidate = `https://x.com/${cleanHandle}`;
    } else if (candidate.includes('.')) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }

  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const platform = detectPlatform(parsed.hostname);
  const handle = extractSocialHandle(parsed, platform);

  return {
    platform,
    url: parsed.toString(),
    handle
  };
}

function parseSocialLinks(input = {}) {
  const candidates = [];

  if (typeof input === 'string') {
    for (const part of input.split(/[,\n]+/)) {
      candidates.push({ value: part, hint: '' });
    }
  } else if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === 'string') {
        candidates.push({ value: item, hint: '' });
      } else if (item && typeof item.url === 'string') {
        candidates.push({ value: item.url, hint: item.platform || '' });
      }
    }
  } else if (input && typeof input === 'object') {
    candidates.push({ value: input.github, hint: 'GitHub' });
    candidates.push({ value: input.linkedin, hint: 'LinkedIn' });
    candidates.push({ value: input.twitter, hint: 'X' });
    candidates.push({ value: input.website, hint: 'Website' });

    if (typeof input.socialLinks === 'string') {
      for (const part of input.socialLinks.split(/[,\n]+/)) {
        candidates.push({ value: part, hint: '' });
      }
    } else if (Array.isArray(input.socialLinks)) {
      for (const item of input.socialLinks) {
        candidates.push({ value: typeof item === 'string' ? item : item?.url, hint: '' });
      }
    }
  }

  const seenUrls = new Set();
  const links = [];

  for (const candidate of candidates) {
    const normalized = normalizeSocialUrl(candidate.value, candidate.hint);
    if (!normalized) continue;

    const dedupeKey = normalized.url.toLowerCase();
    if (seenUrls.has(dedupeKey)) continue;

    seenUrls.add(dedupeKey);
    links.push(normalized);

    if (links.length >= 8) break;
  }

  return links;
}

function validateAvatarUrl(rawUrl) {
  const trimmed = normalizeWhitespace(rawUrl);
  if (!trimmed) return null;

  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : trimmed.includes('.')
      ? `https://${trimmed}`
      : '';

  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function resolveTheme(rawTheme) {
  const key = String(rawTheme ?? '').trim().toLowerCase();
  return THEMES[key] ? key : 'violet';
}

function generateAvatarSvg({ initials = 'UP', theme = 'violet' }) {
  const palette = THEMES[resolveTheme(theme)];
  const safeInitials = escapeHtml(String(initials).slice(0, 2).toUpperCase() || 'UP');
  const gradId = `avatarGrad-${resolveTheme(theme)}`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Avatar ${safeInitials}">`,
    `  <defs>`,
    `    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `      <stop offset="0%" stop-color="${palette.primary}"/>`,
    `      <stop offset="100%" stop-color="${palette.secondary}"/>`,
    `    </linearGradient>`,
    `  </defs>`,
    `  <rect width="160" height="160" rx="80" fill="url(#${gradId})"/>`,
    `  <circle cx="80" cy="80" r="71" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>`,
    `  <text x="80" y="94" text-anchor="middle" fill="#ffffff" font-family="Poppins, Segoe UI, Arial, sans-serif" font-size="52" font-weight="700" letter-spacing="2">${safeInitials}</text>`,
    `</svg>`
  ].join('\n');
}

function processProfileInput(body = {}) {
  const errors = [];

  const nameInfo = normalizeName(body.name);
  if (!nameInfo) {
    errors.push('Full name is required.');
  }

  const bioInfo = processBio(body.bio);
  if (!bioInfo.bio) {
    errors.push('Bio is required.');
  }

  const role = toTitleCase(body.role || '').slice(0, 70);
  const skills = parseSkills(body.skills);
  const socialLinks = parseSocialLinks(body);
  const avatarUrl = validateAvatarUrl(body.avatarUrl || body.image);

  if ((body.avatarUrl || body.image) && String(body.avatarUrl || body.image).trim() && !avatarUrl) {
    errors.push('Avatar image URL must be a valid http(s) URL.');
  }

  const theme = resolveTheme(body.theme);

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const avatarSvg = generateAvatarSvg({
    initials: nameInfo.initials,
    theme
  });

  return {
    valid: true,
    data: {
      name: nameInfo.displayName,
      role,
      handle: nameInfo.handle,
      initials: nameInfo.initials,
      bio: bioInfo.bio,
      bioWordCount: bioInfo.wordCount,
      bioCharCount: bioInfo.charCount,
      skills,
      socialLinks,
      avatarUrl,
      theme,
      avatarSvg
    }
  };
}

module.exports = {
  THEMES,
  escapeHtml,
  normalizeWhitespace,
  toTitleCase,
  extractInitials,
  slugify,
  normalizeName,
  processBio,
  parseSkills,
  normalizeSocialUrl,
  parseSocialLinks,
  validateAvatarUrl,
  resolveTheme,
  generateAvatarSvg,
  processProfileInput
};
