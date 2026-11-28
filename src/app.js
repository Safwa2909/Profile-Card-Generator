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

  function buildSerializedProfiles() {
    return db.listProfiles().map((profile) => ({
      ...profile,
      cardHtml: renderProfileCardHtml(profile, { isPreview: false, showActions: true, selectable: true }),
      previewHtml: renderProfileCardHtml(profile, { isPreview: false, showActions: false })
    }));
  }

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
    const cardHtml = renderProfileCardHtml(saved, { isPreview: false, showActions: false });

    return res.status(201).send(
      renderHomePage({
        profiles,
        currentCardHtml: cardHtml,
        currentProfile: saved,
        formValues: {},
        notice: `Profile card for ${saved.name} generated and saved to archive!`
      })
    );
  });

  function handleCreateProfile(req, res) {
    const result = processProfileInput(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        errors: result.errors
      });
    }

    const saved = db.createProfile(result.data);
    const cardHtml = renderProfileCardHtml(saved, { isPreview: false, showActions: false });

    return res.status(201).json({
      success: true,
      profile: saved,
      cardHtml,
      avatarSvg: saved.avatarSvg
    });
  }

  function handleUpdateProfile(req, res) {
    const existing = db.getProfileById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found.'
      });
    }

    const result = processProfileInput(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        errors: result.errors
      });
    }

    const updated = db.updateProfile(existing.id, result.data);
    const cardHtml = renderProfileCardHtml(updated, { isPreview: false, showActions: false });

    return res.json({
      success: true,
      profile: updated,
      cardHtml,
      avatarSvg: updated.avatarSvg
    });
  }

  app.get('/profiles', (req, res) => {
    res.json({ success: true, profiles: buildSerializedProfiles() });
  });

  app.post('/profiles', handleCreateProfile);

  app.get('/profiles/:id', (req, res) => {
    const profile = db.getProfileById(req.params.id);
    if (!profile) {
      return res.status(404).send(renderNotFoundPage());
    }
    return res.send(renderProfileDetailPage(profile));
  });

  app.put('/profiles/:id', handleUpdateProfile);

  app.delete('/profiles/:id', (req, res) => {
    const deleted = db.deleteProfile(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found.'
      });
    }
    return res.json({ success: true });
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
    res.json({ success: true, profiles: buildSerializedProfiles() });
  });

  app.get('/api/profiles/:id', (req, res) => {
    const profile = db.getProfileById(req.params.id);
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: 'Profile not found.'
      });
    }
    return res.json({
      success: true,
      profile,
      cardHtml: renderProfileCardHtml(profile, { isPreview: false, showActions: false })
    });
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

  app.post('/api/profiles', handleCreateProfile);

  app.put('/api/profiles/:id', handleUpdateProfile);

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
