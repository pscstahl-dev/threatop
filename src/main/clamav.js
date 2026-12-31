'use strict';

// Finds ClamAV on Windows, sets up the bundled copy on first run, and keeps the
// virus definitions current. The app and the screensaver each have a copy of this file.

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const INSTALL_DIR = 'C:\\ClamAV';
const DATABASE_DIR = path.join(INSTALL_DIR, 'database');
const ONE_DAY = 24 * 60 * 60 * 1000;

let updater = null;
let lastAttempt = 0;

function installBundled(bundledDir) {
  fs.mkdirSync(INSTALL_DIR, { recursive: true });
  execSync(`xcopy "${bundledDir}\\*" "${INSTALL_DIR}\\" /E /I /Y /Q`, { windowsHide: true });
  const conf = path.join(INSTALL_DIR, 'freshclam.conf');
  if (!fs.existsSync(conf)) {
    const sample = fs.readFileSync(path.join(INSTALL_DIR, 'conf_examples', 'freshclam.conf.sample'), 'utf8');
    fs.writeFileSync(conf, sample.replace(/^Example/m, '#Example'));
  }
}

function findClamAV() {
  const installed = path.join(INSTALL_DIR, 'clamscan.exe');
  if (fs.existsSync(installed)) return installed;

  const candidates = [
    'C:\\Program Files\\ClamAV\\clamscan.exe',
    'C:\\Program Files (x86)\\ClamAV\\clamscan.exe',
    path.join(os.homedir(), 'scoop', 'apps', 'clamav', 'current', 'clamscan.exe'),
  ];

  const bundledDir = path.join(process.resourcesPath || '', 'clamav-bin');
  if (fs.existsSync(path.join(bundledDir, 'clamscan.exe'))) {
    try {
      installBundled(bundledDir);
      return installed;
    } catch (e) {
      console.log('ClamAV install error:', e.message);
    }
  }
  return candidates.find((p) => fs.existsSync(p)) || 'clamscan';
}

function definitionFile(name) {
  return ['.cvd', '.cld'].map((ext) => path.join(DATABASE_DIR, name + ext)).find((p) => fs.existsSync(p));
}

// Only our own C:\ClamAV copy is managed here. Other installs look after themselves.
function definitionsReady(clamscan) {
  if (path.dirname(clamscan) !== INSTALL_DIR) return true;
  return !!(definitionFile('main') && definitionFile('daily'));
}

function runFreshclam() {
  if (updater) return updater;
  lastAttempt = Date.now();
  updater = new Promise((resolve) => {
    let log = '';
    const done = (success) => { updater = null; resolve({ success, log }); };
    try {
      fs.mkdirSync(DATABASE_DIR, { recursive: true });
      const proc = spawn(path.join(INSTALL_DIR, 'freshclam.exe'), [], { windowsHide: true });
      proc.stdout.on('data', (d) => { log += d; });
      proc.stderr.on('data', (d) => { log += d; });
      proc.on('error', (e) => { log += e.message; done(false); });
      proc.on('close', (code) => done(code === 0));
    } catch (e) {
      log += e.message;
      done(false);
    }
  });
  return updater;
}

// Downloads missing definitions, or refreshes them once a day.
function keepDefinitionsCurrent(clamscan) {
  if (path.dirname(clamscan) !== INSTALL_DIR || updater) return;
  const daily = definitionFile('daily');
  const stale = !daily || !definitionFile('main') || Date.now() - fs.statSync(daily).mtimeMs > ONE_DAY;
  const wait = definitionsReady(clamscan) ? ONE_DAY : 60 * 1000;
  if (stale && Date.now() - lastAttempt > wait) runFreshclam();
}

module.exports = { findClamAV, definitionsReady, keepDefinitionsCurrent, runFreshclam };
