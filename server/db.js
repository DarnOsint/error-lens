'use strict';

const Database = require('better-sqlite3');
const path     = require('path');
const fs       = require('fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'errors.db'));

// Enable WAL mode for better concurrent performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ──────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    dsn         TEXT NOT NULL UNIQUE,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS error_groups (
    id           TEXT PRIMARY KEY,
    project_id   TEXT NOT NULL,
    fingerprint  TEXT NOT NULL,
    type         TEXT NOT NULL,
    message      TEXT NOT NULL,
    first_seen   TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen    TEXT NOT NULL DEFAULT (datetime('now')),
    count        INTEGER NOT NULL DEFAULT 1,
    resolved     INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (project_id) REFERENCES projects(id)
  );

  CREATE TABLE IF NOT EXISTS events (
    id           TEXT PRIMARY KEY,
    group_id     TEXT NOT NULL,
    project_id   TEXT NOT NULL,
    type         TEXT NOT NULL,
    message      TEXT NOT NULL,
    stack        TEXT,
    context      TEXT,
    user_agent   TEXT,
    url          TEXT,
    level        TEXT NOT NULL DEFAULT 'error',
    timestamp    TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (group_id) REFERENCES error_groups(id)
  );

  CREATE INDEX IF NOT EXISTS idx_events_group    ON events(group_id);
  CREATE INDEX IF NOT EXISTS idx_events_project  ON events(project_id);
  CREATE INDEX IF NOT EXISTS idx_groups_project  ON error_groups(project_id);
  CREATE INDEX IF NOT EXISTS idx_groups_fp       ON error_groups(fingerprint, project_id);
`);

// ── Helpers ──────────────────────────────────────────────────────────────────
function fingerprint(type, message) {
  // Simple fingerprint: type + first line of message
  const first = (message || '').split('\n')[0].substring(0, 200);
  return `${type}:${first}`;
}

function createProject(id, name) {
  const dsn = `http://localhost:${process.env.PORT || 3001}/ingest/${id}`;
  db.prepare(`INSERT INTO projects (id, name, dsn) VALUES (?, ?, ?)`).run(id, name, dsn);
  return db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id);
}

function getProjects() {
  return db.prepare(`SELECT * FROM projects ORDER BY created_at DESC`).all();
}

function getProject(id) {
  return db.prepare(`SELECT * FROM projects WHERE id = ?`).get(id);
}

function getProjectByDsn(projectId) {
  return db.prepare(`SELECT * FROM projects WHERE id = ?`).get(projectId);
}

function ingestEvent(projectId, payload) {
  const { v4: uuidv4 } = require('uuid');

  const errorType    = payload.type || 'Error';
  const errorMessage = payload.message || 'Unknown error';
  const fp           = fingerprint(errorType, errorMessage);
  const eventId      = uuidv4();

  // Upsert error group
  const existing = db.prepare(
    `SELECT * FROM error_groups WHERE fingerprint = ? AND project_id = ?`
  ).get(fp, projectId);

  let groupId;
  if (existing) {
    groupId = existing.id;
    db.prepare(
      `UPDATE error_groups SET count = count + 1, last_seen = datetime('now'), resolved = 0 WHERE id = ?`
    ).run(groupId);
  } else {
    groupId = uuidv4();
    db.prepare(
      `INSERT INTO error_groups (id, project_id, fingerprint, type, message) VALUES (?, ?, ?, ?, ?)`
    ).run(groupId, projectId, fp, errorType, errorMessage);
  }

  // Insert event
  db.prepare(`
    INSERT INTO events (id, group_id, project_id, type, message, stack, context, user_agent, url, level)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    eventId, groupId, projectId,
    errorType, errorMessage,
    payload.stack   || null,
    payload.context ? JSON.stringify(payload.context) : null,
    payload.userAgent || null,
    payload.url    || null,
    payload.level  || 'error'
  );

  return { eventId, groupId };
}

function getGroups(projectId, { resolved = 0, limit = 50, offset = 0 } = {}) {
  return db.prepare(`
    SELECT * FROM error_groups
    WHERE project_id = ? AND resolved = ?
    ORDER BY last_seen DESC
    LIMIT ? OFFSET ?
  `).all(projectId, resolved ? 1 : 0, limit, offset);
}

function getGroupEvents(groupId, limit = 20) {
  return db.prepare(`
    SELECT * FROM events WHERE group_id = ?
    ORDER BY timestamp DESC LIMIT ?
  `).all(groupId, limit);
}

function resolveGroup(groupId) {
  db.prepare(`UPDATE error_groups SET resolved = 1 WHERE id = ?`).run(groupId);
}

function unresolveGroup(groupId) {
  db.prepare(`UPDATE error_groups SET resolved = 0 WHERE id = ?`).run(groupId);
}

function deleteGroup(groupId) {
  db.prepare(`DELETE FROM events WHERE group_id = ?`).run(groupId);
  db.prepare(`DELETE FROM error_groups WHERE id = ?`).run(groupId);
}

function getStats(projectId) {
  const total   = db.prepare(`SELECT COUNT(*) as c FROM error_groups WHERE project_id = ?`).get(projectId)?.c || 0;
  const unresolved = db.prepare(`SELECT COUNT(*) as c FROM error_groups WHERE project_id = ? AND resolved = 0`).get(projectId)?.c || 0;
  const today   = db.prepare(`SELECT COUNT(*) as c FROM events WHERE project_id = ? AND date(timestamp) = date('now')`).get(projectId)?.c || 0;
  const thisWeek = db.prepare(`SELECT COUNT(*) as c FROM events WHERE project_id = ? AND timestamp >= datetime('now', '-7 days')`).get(projectId)?.c || 0;

  // Events per day last 7 days
  const daily = db.prepare(`
    SELECT date(timestamp) as day, COUNT(*) as count
    FROM events WHERE project_id = ? AND timestamp >= datetime('now', '-7 days')
    GROUP BY date(timestamp) ORDER BY day
  `).all(projectId);

  return { total, unresolved, today, thisWeek, daily };
}

module.exports = {
  createProject, getProjects, getProject, getProjectByDsn,
  ingestEvent, getGroups, getGroupEvents, resolveGroup, unresolveGroup,
  deleteGroup, getStats,
};
