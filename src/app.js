const path = require('node:path');
const express = require('express');
const { createDatabase } = require('./db');
const { processProfileInput } = require('./profileProcessor');
const {
  renderProfileCardHtml,
  renderHomePage,
  renderProfileDetailPage,
  renderNotFoundPage
} = require('./renderer');

function createApp({ dbPath } = {}) {
  const db = createDatabase(dbPath);
  const app = express();

  app.use(express.urlencoded({ extended: true }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/', (req, res) => {
    const profiles = db.listProfiles();
    res.send(renderHomePage({ profiles }));
  });

  app.post('/generate', (req, res) => {
    const result = processProfileInput(req.body);
    if (!result.valid) {
      const profiles = db.listProfiles();
      return res.status(400).send(
        renderHomePage({
          profiles,
          formValues: req.body,
          errors: result.errors
        })
      );
    }

    const saved = db.createProfile(result.data);
    const profiles = db.listProfiles();
    const cardHtml = renderProfileCardHtml(saved);

    return res.status(201).send(
      renderHomePage({
        profiles,
        currentCardHtml: cardHtml,
        currentProfile: saved,
        formValues: req.body,
        notice: `Profile card #${saved.id} (${saved.name}) generated and saved to SQLite!`
      })
    );
  });

  app.get('/profiles/:id', (req, res) => {
    const profile = db.getProfileById(req.params.id);
    if (!profile) {
      return res.status(404).send(renderNotFoundPage());
    }
    return res.send(renderProfileDetailPage(profile));
  });

  app.get('/api/health', (req, res) => {
    const profiles = db.listProfiles(200);
    res.json({
      ok: true,
      database: 'sqlite',
      totalProfiles: profiles.length
    });
  });

  app.get('/api/profiles', (req, res) => {
    const profiles = db.listProfiles();
    const cards = profiles.map((profile) => ({
      ...profile,
      cardHtml: renderProfileCardHtml(profile)
    }));
    res.json({ success: true, profiles: cards });
  });

  app.post('/api/preview', (req, res) => {
    const result = processProfileInput(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        errors: result.errors
      });
    }

    const cardHtml = renderProfileCardHtml(result.data, {
      isPreview: true,
      showActions: false
    });

    return res.json({
      success: true,
      profile: result.data,
      cardHtml
    });
  });

  app.post('/api/profiles', (req, res) => {
    const result = processProfileInput(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        errors: result.errors
      });
    }

    const saved = db.createProfile(result.data);
    const cardHtml = renderProfileCardHtml(saved);

    return res.status(201).json({
      success: true,
      profile: saved,
      cardHtml
    });
  });

  app.delete('/api/profiles/:id', (req, res) => {
    const deleted = db.deleteProfile(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found.'
      });
    }
    return res.json({ success: true });
  });

  return { app, db };
}

module.exports = { createApp };
