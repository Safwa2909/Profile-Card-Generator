const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { DatabaseSync } = require('node:sqlite');
const {
  normalizeName,
  processBio,
  parseSkills,
  parseSocialLinks,
  processProfileInput,
  resolveTheme,
  resolveAvatarStyle,
  resolveAccentPalette,
  resolveCardPreset,
  generateAvatarSvg,
  escapeHtml
} = require('../src/profileProcessor');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');

describe('String manipulation and Avatar Studio SVG generation', () => {
  it('normalizes names, extracts initials, and builds slug handles', () => {
    const info = normalizeName('   ada   lovelace  ');
    assert.deepEqual(info, {
      displayName: 'Ada Lovelace',
      initials: 'AL',
      handle: '@ada-lovelace'
    });
  });

  it('normalizes bio whitespace and counts words', () => {
    const bio = processBio('  Hello   world \r\n\r\n\r\n  Node.js   developer  ');
    assert.equal(bio.bio, 'Hello world\n\nNode.js developer');
    assert.equal(bio.wordCount, 4);
  });

  it('parses, deduplicates, and normalizes skill casing', () => {
    const skills = parseSkills('js, NODEJS, html, JS, sqlite, custom skill');
    assert.deepEqual(skills, ['JavaScript', 'Node.js', 'HTML', 'SQLite', 'Custom Skill']);
  });

  it('normalizes social usernames and URLs and rejects unsafe schemes', () => {
    const links = parseSocialLinks({
      github: '@octocat',
      linkedin: 'grace-hopper',
      twitter: 'twitter.com/grace',
      website: 'javascript:alert(1)'
    });

    assert.equal(links.length, 3);
    assert.equal(links[0].platform, 'GitHub');
    assert.equal(links[0].url, 'https://github.com/octocat');
    assert.equal(links[0].handle, '@octocat');
    assert.equal(links[1].platform, 'LinkedIn');
    assert.equal(links[1].url, 'https://linkedin.com/in/grace-hopper');
    assert.equal(links[2].platform, 'X');
    assert.equal(links[2].url, 'https://twitter.com/grace');
  });

  it('escapes HTML entities to prevent XSS', () => {
    assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  });

  it('generates deterministic bespoke SVGs for all 4 avatar styles and 6 accent palettes', () => {
    assert.equal(resolveTheme('unknown'), 'carbon');
    assert.equal(resolveAvatarStyle('pixel'), 'pixel');
    assert.equal(resolveCardPreset('terminal'), 'terminal');
    assert.equal(resolveAccentPalette('#15803D').key, 'forest');
    assert.equal(resolveAccentPalette('crimson').hex, '#B91C1C');

    for (const style of ['monogram', 'geometric', 'pixel', 'character']) {
      const svg1 = generateAvatarSvg({
        initials: 'LT',
        handle: '@linus-torvalds',
        avatarStyle: style,
        accentColor: '#D97706'
      });
      const svg2 = generateAvatarSvg({
        initials: 'LT',
        handle: '@linus-torvalds',
        avatarStyle: style,
        accentColor: '#D97706'
      });

      assert.equal(svg1, svg2);
      assert.ok(svg1.includes('<svg'));
      assert.ok(!svg1.includes('#8b5cf6'));
      assert.ok(!svg1.includes('#06b6d4'));
    }
  });

  it('validates required fields and processes avatar style, accent, preset, and status', () => {
    const invalid = processProfileInput({ name: '   ', bio: '' });
    assert.equal(invalid.valid, false);
    assert.equal(invalid.errors.length, 2);

    const valid = processProfileInput({
      name: 'linus torvalds',
      bio: 'Creator of Linux and Git.',
      skills: 'c, git, linux',
      avatarStyle: 'geometric',
      accentColor: '#15803D',
      cardPreset: 'terminal',
      status: 'Building'
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.data.avatarStyle, 'geometric');
    assert.equal(valid.data.accentColor, '#15803D');
    assert.equal(valid.data.cardPreset, 'terminal');
    assert.equal(valid.data.status, 'Building');
    assert.ok(valid.data.avatarSvg.includes('<svg'));
  });
});

describe('SQLite persistence, auto-migration, and Express routes', () => {
  let db;
  let appBundle;
  let server;
  let baseUrl;

  beforeEach(async () => {
    db = createDatabase(':memory:');
    appBundle = createApp({ dbPath: ':memory:' });
    await new Promise((resolve) => {
      server = appBundle.app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    db.close();
    await new Promise((resolve) => server.close(() => resolve()));
    appBundle.db.close();
  });

  it('auto-migrates legacy profiles table missing new studio columns', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'profile-studio-migrate-'));
    const legacyPath = path.join(tmpDir, 'legacy.db');
    const raw = new DatabaseSync(legacyPath);
    raw.exec(`
      CREATE TABLE profiles (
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
      INSERT INTO profiles (name, role, handle, initials, bio, bio_word_count)
      VALUES ('Legacy User', 'Builder', '@legacy-user', 'LU', 'Existing bio row.', 3);
    `);
    raw.close();

    const migratedDb = createDatabase(legacyPath);
    const rows = migratedDb.listProfiles();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].avatarStyle, 'monogram');
    assert.equal(rows[0].accentColor, '#D97706');
    assert.equal(rows[0].cardPreset, 'editorial');
    assert.equal(rows[0].status, '');
    migratedDb.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('stores, retrieves, lists, and deletes profiles with new studio columns', () => {
    const processed = processProfileInput({
      name: 'margaret hamilton',
      role: 'systems engineer',
      bio: 'Apollo flight software pioneer.',
      skills: 'c, systems, testing',
      github: 'mhamilton',
      avatarStyle: 'character',
      accentColor: '#B91C1C',
      cardPreset: 'compact',
      status: 'Open to Work'
    });

    const created = db.createProfile(processed.data);
    assert.equal(created.id, 1);
    assert.equal(created.avatarStyle, 'character');
    assert.equal(created.accentColor, '#B91C1C');
    assert.equal(created.cardPreset, 'compact');
    assert.equal(created.status, 'Open to Work');

    const fetched = db.getProfileById(1);
    assert.equal(fetched.handle, '@margaret-hamilton');

    const updatedData = processProfileInput({
      name: 'margaret e. hamilton',
      role: 'director of software engineering',
      bio: 'Led Apollo Guidance Computer software.',
      skills: 'c, systems, aerospace',
      github: 'mhamilton',
      avatarStyle: 'pixel',
      accentColor: '#15803D',
      cardPreset: 'terminal',
      status: 'Building'
    });
    const updated = db.updateProfile(1, updatedData.data);
    assert.equal(updated.id, 1);
    assert.equal(updated.name, 'Margaret E. Hamilton');
    assert.equal(updated.avatarStyle, 'pixel');
    assert.equal(updated.accentColor, '#15803D');
    assert.equal(updated.cardPreset, 'terminal');
    assert.equal(updated.status, 'Building');
    assert.equal(db.updateProfile(999, updatedData.data), null);

    assert.equal(db.listProfiles().length, 1);
    assert.equal(db.deleteProfile(1), true);
    assert.equal(db.listProfiles().length, 0);
  });

  it('serves studio page with Avatar Customizer, presets, download buttons, and gallery search', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('PROFILE STUDIO &bull; DYNAMIC CARD BUILDER'));
    assert.ok(html.includes('Avatar Customizer'));
    assert.ok(html.includes('downloadPngBtn'));
    assert.ok(html.includes('downloadSvgBtn'));
    assert.ok(html.includes('clearFormBtn'));
    assert.ok(html.includes('editModeBanner'));
    assert.ok(html.includes('cancelEditBtn'));
    assert.ok(html.includes('gallerySearchInput'));
    assert.ok(html.includes('Terminal Dev'));
    assert.ok(html.includes('Compact Badge'));
  });

  it('previews dynamic HTML card with preset and status at POST /api/preview', async () => {
    const res = await fetch(`${baseUrl}/api/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'alan turing',
        bio: 'Mathematician and computer scientist.',
        skills: 'logic, cryptography',
        avatarStyle: 'pixel',
        accentColor: '#C2410C',
        cardPreset: 'terminal',
        status: 'Available for Hire'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.cardHtml.includes('Alan Turing'));
    assert.ok(data.cardHtml.includes('data-preset="terminal"'));
    assert.ok(data.cardHtml.includes('Available for Hire'));
    assert.ok(!data.cardHtml.includes('card-meta-stats'));
    assert.ok(!data.cardHtml.includes('WORDS'));
    assert.ok(!data.cardHtml.includes('CARD #'));
    assert.equal(appBundle.db.listProfiles().length, 0);
  });

  it('processes URL-encoded form POST /generate, lists via GET /profiles, and deletes via DELETE /profiles/:id', async () => {
    const body = new URLSearchParams({
      name: 'katherine johnson',
      role: 'orbital mathematician',
      bio: 'Calculated trajectories for Mercury and Apollo missions.',
      skills: 'math, orbital mechanics, python',
      github: 'kjohnson',
      avatarStyle: 'geometric',
      accentColor: '#334155',
      cardPreset: 'compact',
      status: 'Building'
    });

    const res = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    assert.equal(res.status, 201);
    const html = await res.text();
    assert.ok(html.includes('Katherine Johnson'));
    assert.ok(html.includes('data-preset="compact"'));
    assert.ok(html.includes('Building'));
    assert.ok(html.includes('id="name" name="name" required placeholder="e.g. grace hopper" value=""'));
    assert.ok(!html.includes('CARD #'));
    assert.ok(!html.includes('card-meta-stats'));

    const listRes = await fetch(`${baseUrl}/profiles`);
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.equal(listData.success, true);
    assert.equal(listData.profiles.length, 1);
    assert.equal(listData.profiles[0].avatarStyle, 'geometric');
    assert.ok(listData.profiles[0].cardHtml.includes('load-preview-btn'));
    assert.ok(listData.profiles[0].cardHtml.includes('edit-profile-btn'));
    assert.ok(listData.profiles[0].previewHtml.includes('Katherine Johnson'));
    assert.ok(listData.profiles[0].avatarSvg.includes('<svg'));
    assert.ok(!listData.profiles[0].cardHtml.includes('CARD #'));
    assert.ok(!listData.profiles[0].cardHtml.includes('card-meta-stats'));

    const singleApiRes = await fetch(`${baseUrl}/api/profiles/1`);
    assert.equal(singleApiRes.status, 200);
    const singleApiData = await singleApiRes.json();
    assert.equal(singleApiData.success, true);
    assert.ok(singleApiData.cardHtml.includes('Katherine Johnson'));
    assert.ok(!singleApiData.cardHtml.includes('load-preview-btn'));

    const detailRes = await fetch(`${baseUrl}/profiles/1`);
    assert.equal(detailRes.status, 200);
    const detailHtml = await detailRes.text();
    assert.ok(detailHtml.includes('Katherine Johnson'));
    assert.ok(!detailHtml.includes('CARD #'));
    assert.ok(!detailHtml.includes('card-meta-stats'));

    const delRes = await fetch(`${baseUrl}/profiles/1`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
    const afterList = await (await fetch(`${baseUrl}/profiles`)).json();
    assert.equal(afterList.profiles.length, 0);
  });

  it('prevents XSS via JSON API and rejects unknown delete ids', async () => {
    const createRes = await fetch(`${baseUrl}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: '<script>tim berners-lee</script>',
        bio: 'Invented the World Wide Web.',
        skills: 'html, http, urls',
        website: 'w3.org'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.success, true);
    assert.ok(!created.cardHtml.includes('<script>'));
    assert.ok(created.cardHtml.includes('https://w3.org/'));

    const delRes = await fetch(`${baseUrl}/profiles/${created.profile.id}`, {
      method: 'DELETE'
    });
    assert.equal(delRes.status, 200);

    const notFoundRes = await fetch(`${baseUrl}/profiles/${created.profile.id}`);
    assert.equal(notFoundRes.status, 404);
  });

  it('updates an existing profile via PUT /profiles/:id and validates missing or invalid payloads', async () => {
    const createRes = await fetch(`${baseUrl}/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'grace hopper',
        role: 'compiler pioneer',
        bio: 'Created the first linker and COBOL.',
        skills: 'cobol, compilers',
        avatarStyle: 'monogram',
        accentColor: '#D97706',
        cardPreset: 'editorial',
        status: 'Building'
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();

    const updateRes = await fetch(`${baseUrl}/profiles/${created.profile.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'admiral grace hopper',
        role: 'rear admiral & computer scientist',
        bio: 'Pioneered machine-independent programming languages.',
        skills: 'cobol, compilers, leadership',
        github: 'ghopper',
        avatarStyle: 'character',
        accentColor: '#C2410C',
        cardPreset: 'terminal',
        status: 'Available for Hire'
      })
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.success, true);
    assert.equal(updated.profile.id, created.profile.id);
    assert.equal(updated.profile.name, 'Admiral Grace Hopper');
    assert.equal(updated.profile.handle, '@admiral-grace-hopper');
    assert.equal(updated.profile.avatarStyle, 'character');
    assert.equal(updated.profile.accentColor, '#C2410C');
    assert.equal(updated.profile.cardPreset, 'terminal');
    assert.equal(updated.profile.status, 'Available for Hire');
    assert.ok(updated.cardHtml.includes('Admiral Grace Hopper'));
    assert.ok(updated.avatarSvg.includes('<svg'));

    const badUpdate = await fetch(`${baseUrl}/profiles/${created.profile.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '', bio: '' })
    });
    assert.equal(badUpdate.status, 400);

    const missingUpdate = await fetch(`${baseUrl}/profiles/9999`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Ghost', bio: 'Missing row.' })
    });
    assert.equal(missingUpdate.status, 404);
  });
});
