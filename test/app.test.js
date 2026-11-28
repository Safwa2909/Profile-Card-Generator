const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeName,
  processBio,
  parseSkills,
  parseSocialLinks,
  processProfileInput,
  resolveTheme,
  escapeHtml
} = require('../src/profileProcessor');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');

describe('String manipulation and input processing', () => {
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

  it('resolves curated editorial themes and generates solid studio SVG avatar', () => {
    assert.equal(resolveTheme('unknown'), 'carbon');
    assert.equal(resolveTheme('terracotta'), 'terracotta');
    assert.equal(resolveTheme('forest'), 'forest');
    assert.equal(resolveTheme('slate'), 'slate');
    assert.equal(resolveTheme('violet'), 'carbon');

    const invalid = processProfileInput({ name: '   ', bio: '' });
    assert.equal(invalid.valid, false);
    assert.equal(invalid.errors.length, 2);

    const valid = processProfileInput({
      name: 'linus torvalds',
      bio: 'Creator of Linux and Git.',
      skills: 'c, git, linux',
      theme: 'forest'
    });
    assert.equal(valid.valid, true);
    assert.equal(valid.data.theme, 'forest');
    assert.equal(valid.data.initials, 'LT');
    assert.ok(valid.data.avatarSvg.includes('<svg'));
    assert.ok(valid.data.avatarSvg.includes('>LT</text>'));
    assert.ok(!valid.data.avatarSvg.includes('#8b5cf6'));
  });
});

describe('SQLite persistence and Express routes', () => {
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

  it('stores, retrieves, lists, and deletes profiles in SQLite', () => {
    const processed = processProfileInput({
      name: 'margaret hamilton',
      role: 'systems engineer',
      bio: 'Apollo flight software pioneer.',
      skills: 'c, systems, testing',
      github: 'mhamilton'
    });

    const created = db.createProfile(processed.data);
    assert.equal(created.id, 1);
    assert.equal(created.name, 'Margaret Hamilton');
    assert.equal(created.theme, 'carbon');
    assert.deepEqual(created.skills, ['C', 'Systems', 'Testing']);

    const fetched = db.getProfileById(1);
    assert.equal(fetched.handle, '@margaret-hamilton');

    assert.equal(db.listProfiles().length, 1);
    assert.equal(db.deleteProfile(1), true);
    assert.equal(db.listProfiles().length, 0);
  });

  it('serves the redesigned studio form page at GET /', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('PROFILE STUDIO &bull; DYNAMIC CARD BUILDER'));
    assert.ok(html.includes('Space+Grotesk'));
    assert.ok(html.includes('JetBrains+Mono'));
    assert.ok(html.includes('uiModeToggle'));
    assert.ok(html.includes('action="/generate"'));
  });

  it('previews dynamic HTML card without saving to DB at POST /api/preview', async () => {
    const res = await fetch(`${baseUrl}/api/preview`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'alan turing',
        bio: 'Mathematician and computer scientist.',
        skills: 'logic, cryptography',
        theme: 'terracotta'
      })
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.success, true);
    assert.ok(data.cardHtml.includes('Alan Turing'));
    assert.ok(data.cardHtml.includes('data-theme="terracotta"'));
    assert.ok(data.cardHtml.includes('LIVE PREVIEW'));
    assert.equal(appBundle.db.listProfiles().length, 0);
  });

  it('processes URL-encoded form POST /generate, stores in SQLite, and returns dynamic HTML', async () => {
    const body = new URLSearchParams({
      name: 'katherine johnson',
      role: 'orbital mathematician',
      bio: 'Calculated trajectories for Mercury and Apollo missions.',
      skills: 'math, orbital mechanics, python',
      github: 'kjohnson',
      theme: 'slate'
    });

    const res = await fetch(`${baseUrl}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });
    assert.equal(res.status, 201);
    const html = await res.text();
    assert.ok(html.includes('Katherine Johnson'));
    assert.ok(html.includes('@katherine-johnson'));
    assert.ok(html.includes('CARD #1'));

    const detailRes = await fetch(`${baseUrl}/profiles/1`);
    assert.equal(detailRes.status, 200);
    const detailHtml = await detailRes.text();
    assert.ok(detailHtml.includes('Katherine Johnson'));
  });

  it('creates and deletes profiles via JSON API', async () => {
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

    const delRes = await fetch(`${baseUrl}/api/profiles/${created.profile.id}`, {
      method: 'DELETE'
    });
    assert.equal(delRes.status, 200);

    const notFoundRes = await fetch(`${baseUrl}/profiles/${created.profile.id}`);
    assert.equal(notFoundRes.status, 404);
  });
});
