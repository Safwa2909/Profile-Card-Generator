const THEMES = {
  carbon: {
    label: 'Carbon',
    bannerBg: '#19191C',
    bannerAccent: '#D97706',
    avatarBg: '#141416',
    avatarRing: '#D97706',
    avatarText: '#F59E0B',
    accentColor: '#F59E0B',
    accentTextLight: '#B45309',
    softBg: '#1F1F23',
    softBorder: '#323236'
  },
  terracotta: {
    label: 'Terracotta',
    bannerBg: '#7C2D12',
    bannerAccent: '#C2410C',
    avatarBg: '#9A3412',
    avatarRing: '#FDBA74',
    avatarText: '#FFF7ED',
    accentColor: '#FB923C',
    accentTextLight: '#C2410C',
    softBg: '#231A17',
    softBorder: '#432B23'
  },
  forest: {
    label: 'Forest',
    bannerBg: '#143326',
    bannerAccent: '#15803D',
    avatarBg: '#1B4332',
    avatarRing: '#74C69D',
    avatarText: '#ECFDF5',
    accentColor: '#6EE7B7',
    accentTextLight: '#15803D',
    softBg: '#16211C',
    softBorder: '#283B31'
  },
  slate: {
    label: 'Slate',
    bannerBg: '#1E293B',
    bannerAccent: '#334155',
    avatarBg: '#1F242D',
    avatarRing: '#94A3B8',
    avatarText: '#F1F5F9',
    accentColor: '#CBD5E1',
    accentTextLight: '#334155',
    softBg: '#1F1F23',
    softBorder: '#34343A'
  }
};

const AVATAR_STYLES = {
  monogram: { label: 'Monogram' },
  geometric: { label: 'Geometric' },
  pixel: { label: 'Pixel Grid' },
  character: { label: 'Character' }
};

const ACCENT_PALETTES = {
  amber: {
    key: 'amber',
    label: 'Amber',
    hex: '#D97706',
    bright: '#F59E0B',
    bannerBg: '#19191C',
    lightText: '#B45309'
  },
  terracotta: {
    key: 'terracotta',
    label: 'Terracotta',
    hex: '#C2410C',
    bright: '#EA580C',
    bannerBg: '#29150E',
    lightText: '#C2410C'
  },
  forest: {
    key: 'forest',
    label: 'Forest',
    hex: '#15803D',
    bright: '#22C55E',
    bannerBg: '#12241A',
    lightText: '#15803D'
  },
  slate: {
    key: 'slate',
    label: 'Slate',
    hex: '#334155',
    bright: '#94A3B8',
    bannerBg: '#1A2029',
    lightText: '#334155'
  },
  crimson: {
    key: 'crimson',
    label: 'Crimson',
    hex: '#B91C1C',
    bright: '#EF4444',
    bannerBg: '#281314',
    lightText: '#B91C1C'
  },
  obsidian: {
    key: 'obsidian',
    label: 'Obsidian',
    hex: '#18181B',
    bright: '#A1A1AA',
    bannerBg: '#161618',
    lightText: '#18181B'
  }
};

const CARD_PRESETS = {
  editorial: { label: 'Editorial Studio' },
  terminal: { label: 'Terminal Dev' },
  compact: { label: 'Compact Badge' }
};

const STATUS_OPTIONS = ['', 'Open to Work', 'Building', 'Available for Hire'];

const LEGACY_THEME_MAP = {
  violet: 'carbon',
  emerald: 'forest',
  sunset: 'terracotta',
  rose: 'terracotta'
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
  if (THEMES[key]) return key;
  if (LEGACY_THEME_MAP[key]) return LEGACY_THEME_MAP[key];
  return 'carbon';
}

function resolveAvatarStyle(rawStyle) {
  const key = String(rawStyle ?? '').trim().toLowerCase();
  return AVATAR_STYLES[key] ? key : 'monogram';
}

function resolveAccentPalette(rawAccent, fallbackTheme = 'carbon') {
  const normalized = String(rawAccent ?? '').trim().toLowerCase();
  if (ACCENT_PALETTES[normalized]) {
    return ACCENT_PALETTES[normalized];
  }

  for (const palette of Object.values(ACCENT_PALETTES)) {
    if (palette.hex.toLowerCase() === normalized) {
      return palette;
    }
  }

  const themeKey = resolveTheme(fallbackTheme);
  if (themeKey === 'terracotta') return ACCENT_PALETTES.terracotta;
  if (themeKey === 'forest') return ACCENT_PALETTES.forest;
  if (themeKey === 'slate') return ACCENT_PALETTES.slate;
  return ACCENT_PALETTES.amber;
}

function resolveCardPreset(rawPreset) {
  const key = String(rawPreset ?? '').trim().toLowerCase();
  return CARD_PRESETS[key] ? key : 'editorial';
}

function resolveStatus(rawStatus) {
  const trimmed = normalizeWhitespace(rawStatus);
  if (!trimmed || trimmed.toLowerCase() === 'none') return '';
  const match = STATUS_OPTIONS.find((opt) => opt.toLowerCase() === trimmed.toLowerCase());
  return match || trimmed.slice(0, 32);
}

function hashString(str) {
  let hash = 2166136261;
  const input = String(str || 'profile-studio');
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function generateAvatarSvg({
  initials = 'UP',
  handle = '@user',
  theme = 'carbon',
  avatarStyle = 'monogram',
  accentColor = ''
} = {}) {
  const styleKey = resolveAvatarStyle(avatarStyle);
  const palette = resolveAccentPalette(accentColor, theme);
  const safeInitials = escapeHtml(String(initials).slice(0, 2).toUpperCase() || 'UP');
  const seed = hashString(`${handle}|${safeInitials}`);
  const clipId = `avatarClip-${styleKey}-${palette.key}-${seed % 10000}`;

  const accent = palette.hex;
  const bright = palette.bright;
  const bg = '#141416';
  const surface = '#1F1F23';
  const stone = '#323236';
  const bone = '#F5F5F4';

  let artwork = '';

  if (styleKey === 'geometric') {
    const rot = (seed % 4) * 90;
    const altOffset = (seed >> 3) % 2 === 0 ? 18 : -18;
    artwork = `
      <rect width="160" height="160" fill="${bg}"/>
      <g transform="rotate(${rot} 80 80)">
        <rect x="0" y="0" width="80" height="80" fill="${surface}"/>
        <rect x="80" y="80" width="80" height="80" fill="${stone}"/>
        <path d="M 80 0 A 80 80 0 0 1 160 80 L 80 80 Z" fill="${accent}"/>
        <circle cx="${80 + altOffset}" cy="80" r="34" fill="${bright}" fill-opacity="0.92"/>
        <circle cx="48" cy="112" r="24" fill="${bone}"/>
        <polygon points="18,22 66,22 42,64" fill="${accent}" fill-opacity="0.85"/>
      </g>
      <circle cx="80" cy="80" r="24" fill="${bg}" stroke="${bright}" stroke-width="2"/>
      <text x="80" y="87" text-anchor="middle" fill="${bone}" font-family="'Space Grotesk', Inter, sans-serif" font-size="18" font-weight="700" letter-spacing="1">${safeInitials}</text>
    `;
  } else if (styleKey === 'pixel') {
    const cellSize = 20;
    const offset = 30;
    const cells = [];
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const bitIndex = row * 3 + col;
        const on = ((seed >> bitIndex) & 1) === 1;
        if (!on) continue;
        const color = (row + col + (seed % 3)) % 3 === 0 ? bone : (row % 2 === 0 ? bright : accent);
        const xLeft = offset + col * cellSize;
        const xRight = offset + (4 - col) * cellSize;
        const y = offset + row * cellSize;
        cells.push(`<rect x="${xLeft}" y="${y}" width="${cellSize - 2}" height="${cellSize - 2}" rx="3" fill="${color}"/>`);
        if (col !== 2) {
          cells.push(`<rect x="${xRight}" y="${y}" width="${cellSize - 2}" height="${cellSize - 2}" rx="3" fill="${color}"/>`);
        }
      }
    }
    if (cells.length === 0) {
      cells.push(`<rect x="70" y="70" width="20" height="20" rx="3" fill="${bright}"/>`);
    }
    artwork = `
      <rect width="160" height="160" fill="${bg}"/>
      <rect x="22" y="22" width="116" height="116" rx="14" fill="${surface}" stroke="${stone}" stroke-width="1.5"/>
      ${cells.join('\n      ')}
    `;
  } else if (styleKey === 'character') {
    const visorStyle = seed % 3;
    const antenna = (seed >> 2) % 2 === 0;
    const eyeFill = bone;
    const faceTop = visorStyle === 0
      ? `<rect x="48" y="54" width="64" height="24" rx="10" fill="${bg}" stroke="${bright}" stroke-width="2"/>
         <circle cx="67" cy="66" r="4.5" fill="${eyeFill}"/>
         <circle cx="93" cy="66" r="4.5" fill="${eyeFill}"/>`
      : visorStyle === 1
        ? `<rect x="50" y="56" width="60" height="20" rx="6" fill="${bg}" stroke="${accent}" stroke-width="2"/>
           <rect x="61" y="63" width="14" height="6" rx="3" fill="${bright}"/>
           <rect x="85" y="63" width="14" height="6" rx="3" fill="${bright}"/>`
        : `<circle cx="66" cy="66" r="7" fill="${bg}" stroke="${bright}" stroke-width="2"/>
           <circle cx="94" cy="66" r="7" fill="${bg}" stroke="${bright}" stroke-width="2"/>
           <circle cx="66" cy="66" r="2.5" fill="${bone}"/>
           <circle cx="94" cy="66" r="2.5" fill="${bone}"/>`;
    const crest = antenna
      ? `<line x1="80" y1="22" x2="80" y2="38" stroke="${bright}" stroke-width="3" stroke-linecap="round"/>
         <circle cx="80" cy="20" r="5" fill="${bright}"/>`
      : `<rect x="66" y="30" width="28" height="8" rx="4" fill="${bright}"/>`;

    artwork = `
      <rect width="160" height="160" fill="${bg}"/>
      <circle cx="80" cy="80" r="68" fill="${surface}"/>
      ${crest}
      <path d="M 32 154 C 36 114, 124 114, 128 154 Z" fill="${accent}"/>
      <rect x="42" y="38" width="76" height="62" rx="22" fill="${stone}" stroke="${bright}" stroke-width="2"/>
      ${faceTop}
      <path d="M 68 86 Q 80 93 92 86" fill="none" stroke="${bone}" stroke-width="2.5" stroke-linecap="round"/>
      <text x="80" y="141" text-anchor="middle" fill="${bone}" font-family="'JetBrains Mono', monospace" font-size="13" font-weight="700">${safeInitials}</text>
    `;
  } else {
    const gridId = `monoGrid-${palette.key}-${seed % 1000}`;
    artwork = `
      <defs>
        <pattern id="${gridId}" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="160" height="160" fill="${bg}"/>
      <rect width="160" height="160" fill="url(#${gridId})"/>
      <circle cx="80" cy="80" r="62" fill="${surface}" stroke="${accent}" stroke-width="2.5"/>
      <circle cx="80" cy="80" r="54" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
      <line x1="80" y1="12" x2="80" y2="24" stroke="${bright}" stroke-width="2"/>
      <line x1="80" y1="136" x2="80" y2="148" stroke="${bright}" stroke-width="2"/>
      <text x="80" y="95" text-anchor="middle" fill="${palette.key === 'obsidian' ? bone : bright}" font-family="'Space Grotesk', Inter, system-ui, sans-serif" font-size="48" font-weight="700" letter-spacing="2">${safeInitials}</text>
    `;
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160" role="img" aria-label="Avatar ${safeInitials} (${escapeHtml(styleKey)})">`,
    `  <defs>`,
    `    <clipPath id="${clipId}">`,
    `      <circle cx="80" cy="80" r="78"/>`,
    `    </clipPath>`,
    `  </defs>`,
    `  <g clip-path="url(#${clipId})">`,
    `    ${artwork.trim()}`,
    `  </g>`,
    `  <circle cx="80" cy="80" r="78" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.9"/>`,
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
  const avatarStyle = resolveAvatarStyle(body.avatarStyle || body.avatar_style);
  const accentPalette = resolveAccentPalette(body.accentColor || body.accent_color, theme);
  const cardPreset = resolveCardPreset(body.cardPreset || body.card_preset);
  const status = resolveStatus(body.status);

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const avatarSvg = generateAvatarSvg({
    initials: nameInfo.initials,
    handle: nameInfo.handle,
    theme,
    avatarStyle,
    accentColor: accentPalette.hex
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
      avatarStyle,
      accentColor: accentPalette.hex,
      cardPreset,
      status,
      avatarSvg
    }
  };
}

module.exports = {
  THEMES,
  AVATAR_STYLES,
  ACCENT_PALETTES,
  CARD_PRESETS,
  STATUS_OPTIONS,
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
  resolveAvatarStyle,
  resolveAccentPalette,
  resolveCardPreset,
  resolveStatus,
  generateAvatarSvg,
  processProfileInput
};
