const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { generateAvatarSvg } = require('./profileProcessor');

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
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const insertStmt = db.prepare(`
    INSERT INTO profiles (
      name, role, handle, initials, bio, bio_word_count,
      skills_json, social_links_json, avatar_url, theme
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const selectByIdStmt = db.prepare(`SELECT * FROM profiles WHERE id = ?`);
  const selectAllStmt = db.prepare(`SELECT * FROM profiles ORDER BY id DESC LIMIT ?`);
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
      theme: row.theme || 'carbon',
      createdAt: row.created_at,
      avatarSvg: generateAvatarSvg({ initials: row.initials, theme: row.theme })
    };
  }

  return {
    createProfile(profileData) {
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
        profileData.theme || 'carbon'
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
