'use strict';

// AlienVault OTX access. Each user supplies their own free key. It is stored in
// their own profile folder, never in the source code or the installer, and only
// the main process ever reads it. The screensaver reads the same file.

const { app, net } = require('electron');
const fs = require('fs');
const path = require('path');

const OTX_BASE = 'https://otx.alienvault.com/api/v1';

function settingsFile() {
  return path.join(app.getPath('appData'), 'ThreatOp', 'otx.json');
}

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) || {};
  } catch (_) {
    return {};
  }
}

function writeSettings(settings) {
  const file = settingsFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(settings, null, 2), { mode: 0o600 });
}

// Returns { ok, data } or { ok: false, reason: 'no-key' | 'rejected' | 'offline' }
async function fetchPulses(limit, key = readSettings().key) {
  if (!key) return { ok: false, reason: 'no-key' };
  try {
    const res = await net.fetch(`${OTX_BASE}/pulses/subscribed?limit=${limit}`, {
      headers: { 'X-OTX-API-KEY': key },
    });
    if (res.status === 401 || res.status === 403) return { ok: false, reason: 'rejected' };
    if (!res.ok) return { ok: false, reason: 'offline' };
    return { ok: true, data: await res.json() };
  } catch (_) {
    return { ok: false, reason: 'offline' };
  }
}

module.exports = { readSettings, writeSettings, fetchPulses };
