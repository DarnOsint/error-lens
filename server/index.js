'use strict';

const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { v4: uuidv4 } = require('uuid');

const db = require('./db');

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Serve React client in production
const CLIENT_DIST = path.join(__dirname, '..', 'client', 'dist');
const fs = require('fs');
if (fs.existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST));
}

// ── Ingest endpoint (called by SDK) ──────────────────────────────────────────
app.post('/ingest/:projectId', (req, res) => {
  const { projectId } = req.params;
  const project = db.getProjectByDsn(projectId);

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  try {
    const payload = {
      ...req.body,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    };
    const result = db.ingestEvent(projectId, payload);
    res.json({ ok: true, ...result });
  } catch (err) {
    console.error('Ingest error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// ── Projects API ──────────────────────────────────────────────────────────────
app.get('/api/projects', (req, res) => {
  res.json(db.getProjects());
});

app.post('/api/projects', (req, res) => {
  const { name } = req.body;
  if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
  const id = uuidv4();
  const project = db.createProject(id, name.trim());
  res.json(project);
});

app.get('/api/projects/:id', (req, res) => {
  const project = db.getProject(req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  res.json(project);
});

// ── Error groups API ──────────────────────────────────────────────────────────
app.get('/api/projects/:projectId/groups', (req, res) => {
  const { resolved = '0', limit = '50', offset = '0' } = req.query;
  const groups = db.getGroups(req.params.projectId, {
    resolved: resolved === '1',
    limit: parseInt(limit),
    offset: parseInt(offset),
  });
  res.json(groups);
});

app.get('/api/groups/:groupId/events', (req, res) => {
  const events = db.getGroupEvents(req.params.groupId);
  res.json(events);
});

app.post('/api/groups/:groupId/resolve', (req, res) => {
  db.resolveGroup(req.params.groupId);
  res.json({ ok: true });
});

app.post('/api/groups/:groupId/unresolve', (req, res) => {
  db.unresolveGroup(req.params.groupId);
  res.json({ ok: true });
});

app.delete('/api/groups/:groupId', (req, res) => {
  db.deleteGroup(req.params.groupId);
  res.json({ ok: true });
});

// ── Stats API ──────────────────────────────────────────────────────────────────
app.get('/api/projects/:projectId/stats', (req, res) => {
  res.json(db.getStats(req.params.projectId));
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ ok: true, version: '1.0.0' }));

// ── SPA fallback ──────────────────────────────────────────────────────────────
if (fs.existsSync(CLIENT_DIST)) {
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/ingest')) {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log('');
  console.log('  🔍 error-lens server running');
  console.log(`  → http://localhost:${PORT}`);
  console.log(`  → API: http://localhost:${PORT}/api`);
  console.log('');

  // Create a default project if none exist
  const projects = db.getProjects();
  if (!projects.length) {
    const id = uuidv4();
    const p  = db.createProject(id, 'My App');
    console.log(`  Default project created: ${p.name}`);
    console.log(`  DSN: ${p.dsn}`);
    console.log('');
  }
});
