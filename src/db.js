const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const {
  generateAvatarSvg,
  resolveAvatarStyle,
  resolveAccentPalette,
  resolveCardPreset,
  resolveStatus
} = require('./profileProcessor');

function createDatabase(dbPath = path.join(__dirname, '..', 'data', 'profiles.db')) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      handle TEXT NOT NULL,
      initials TEXT NOT NULL,
      bio TEXT NOT NULL,
      bio_word_count INTEGER NOT NULL DEFAULT 0,
      skills_json TEXT NOT NULL DEFAULT '[]',
      social_links_json TEXT NOT NULL DEFAULT '[]',
      avatar_url TEXT,
      theme TEXT NOT NULL DEFAULT 'carbon',
      avatar_style TEXT NOT NULL DEFAULT 'monogram',
      accent_color TEXT NOT NULL DEFAULT '#D97706',
      card_preset TEXT NOT NULL DEFAULT 'editorial',
      status TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Auto-migrate existing databases safely when new columns are missing
  const existingColumns = new Set(
    db.prepare(`PRAGMA table_info(profiles)`).all().map((col) => col.name)
  );

  const migrations = [
    ['avatar_style', "ALTER TABLE profiles ADD COLUMN avatar_style TEXT NOT NULL DEFAULT 'monogram'"],
    ['accent_color', "ALTER TABLE profiles ADD COLUMN accent_color TEXT NOT NULL DEFAULT '#D97706'"],
    ['card_preset', "ALTER TABLE profiles ADD COLUMN card_preset TEXT NOT NULL DEFAULT 'editorial'"],
    ['status', "ALTER TABLE profiles ADD COLUMN status TEXT NOT NULL DEFAULT ''"]
  ];

  for (const [colName, sql] of migrations) {
    if (!existingColumns.has(colName)) {
      db.exec(sql);
    }
  }

  const insertStmt = db.prepare(`
    INSERT INTO profiles (
      name, role, handle, initials, bio, bio_word_count,
      skills_json, social_links_json, avatar_url, theme,
      avatar_style, accent_color, card_preset, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const selectByIdStmt = db.prepare(`SELECT * FROM profiles WHERE id = ?`);
  const selectAllStmt = db.prepare(`SELECT * FROM profiles ORDER BY id DESC LIMIT ?`);
  const updateByIdStmt = db.prepare(`
    UPDATE profiles SET
      name = ?,
      role = ?,
      handle = ?,
      initials = ?,
      bio = ?,
      bio_word_count = ?,
      skills_json = ?,
      social_links_json = ?,
      avatar_url = ?,
      theme = ?,
      avatar_style = ?,
      accent_color = ?,
      card_preset = ?,
      status = ?
    WHERE id = ?
  `);
  const deleteByIdStmt = db.prepare(`DELETE FROM profiles WHERE id = ?`);

  function hydrateRow(row) {
    if (!row) return null;

    let skills = [];
    let socialLinks = [];
    try {
      skills = JSON.parse(row.skills_json || '[]');
    } catch {
      skills = [];
    }
    try {
      socialLinks = JSON.parse(row.social_links_json || '[]');
    } catch {
      socialLinks = [];
    }

    const theme = row.theme || 'carbon';
    const avatarStyle = resolveAvatarStyle(row.avatar_style);
    const palette = resolveAccentPalette(row.accent_color, theme);
    const cardPreset = resolveCardPreset(row.card_preset);
    const status = resolveStatus(row.status);

    return {
      id: row.id,
      name: row.name,
      role: row.role || '',
      handle: row.handle,
      initials: row.initials,
      bio: row.bio,
      bioWordCount: row.bio_word_count,
      skills,
      socialLinks,
      avatarUrl: row.avatar_url || null,
      theme,
      avatarStyle,
      accentColor: palette.hex,
      cardPreset,
      status,
      createdAt: row.created_at,
      avatarSvg: generateAvatarSvg({
        initials: row.initials,
        handle: row.handle,
        theme,
        avatarStyle,
        accentColor: palette.hex
      })
    };
  }

  return {
    createProfile(profileData) {
      const palette = resolveAccentPalette(profileData.accentColor, profileData.theme);
      const result = insertStmt.run(
        profileData.name,
        profileData.role || '',
        profileData.handle,
        profileData.initials,
        profileData.bio,
        profileData.bioWordCount || 0,
        JSON.stringify(profileData.skills || []),
        JSON.stringify(profileData.socialLinks || []),
        profileData.avatarUrl || null,
        profileData.theme || 'carbon',
        resolveAvatarStyle(profileData.avatarStyle),
        palette.hex,
        resolveCardPreset(profileData.cardPreset),
        resolveStatus(profileData.status)
      );

      return this.getProfileById(Number(result.lastInsertRowid));
    },

    getProfileById(id) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return null;
      const row = selectByIdStmt.get(numericId);
      return hydrateRow(row);
    },

    listProfiles(limit = 50) {
      const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
      const rows = selectAllStmt.all(safeLimit);
      return rows.map(hydrateRow);
    },

    updateProfile(id, profileData) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return null;

      const palette = resolveAccentPalette(profileData.accentColor, profileData.theme);
      const result = updateByIdStmt.run(
        profileData.name,
        profileData.role || '',
        profileData.handle,
        profileData.initials,
        profileData.bio,
        profileData.bioWordCount || 0,
        JSON.stringify(profileData.skills || []),
        JSON.stringify(profileData.socialLinks || []),
        profileData.avatarUrl || null,
        profileData.theme || 'carbon',
        resolveAvatarStyle(profileData.avatarStyle),
        palette.hex,
        resolveCardPreset(profileData.cardPreset),
        resolveStatus(profileData.status),
        numericId
      );

      if (result.changes === 0) return null;
      return this.getProfileById(numericId);
    },

    deleteProfile(id) {
      const numericId = Number(id);
      if (!Number.isInteger(numericId) || numericId <= 0) return false;
      const result = deleteByIdStmt.run(numericId);
      return result.changes > 0;
    },

    close() {
      db.close();
    }
  };
}

module.exports = { createDatabase };
