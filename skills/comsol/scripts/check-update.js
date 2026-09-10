#!/usr/bin/env node
'use strict';

/**
 * Compare the installed skill VERSION with the copy on GitHub.
 * Never modifies files. Always exits 0 so npm postinstall cannot fail.
 *
 * Env:
 *   COMSOL_SKILL_VERSION_FILE  local VERSION path
 *   COMSOL_SKILL_UPDATE_URL    remote VERSION URL or local file path
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');

const DEFAULT_REMOTE =
  'https://raw.githubusercontent.com/2p1c/comsol-skills/master/skills/comsol/VERSION';

function skillRoot() {
  return path.resolve(__dirname, '..');
}

function versionPath() {
  return process.env.COMSOL_SKILL_VERSION_FILE || path.join(skillRoot(), 'VERSION');
}

function readVersion(file) {
  try {
    const v = fs.readFileSync(file, 'utf8').trim().split(/\s+/)[0];
    return v || null;
  } catch {
    return null;
  }
}

function parseVersion(v) {
  if (!v) return null;
  const m = String(v).replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareVersions(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i++) {
    if (pa[i] < pb[i]) return -1;
    if (pa[i] > pb[i]) return 1;
  }
  return 0;
}

function loadRemote(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (!/^https?:\/\//i.test(url)) {
      try {
        resolve(readVersion(url) || '');
      } catch (err) {
        reject(err);
      }
      return;
    }
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(
      url,
      { headers: { 'User-Agent': 'comsol-ai-update-check' } },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          loadRemote(res.headers.location, timeoutMs).then(resolve, reject);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error('HTTP ' + res.statusCode));
          return;
        }
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => {
          data += c;
        });
        res.on('end', () => resolve(data.trim().split(/\s+/)[0]));
      }
    );
    req.setTimeout(timeoutMs, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function upgradeHint() {
  return [
    'Upgrade (will not overwrite existing files unless FORCE_INSTALL=1):',
    '  npm:         FORCE_INSTALL=1 npm install @2p1c/comsol-ai@latest',
    '  git:         git pull && FORCE_INSTALL=1 node scripts/install-skill.js',
    '  skills CLI:  npx skills add 2p1c/comsol-skills -g',
    '  Claude Code: /plugin marketplace update',
    '  manual:      cp -r skills/comsol ~/.agents/skills/comsol',
  ].join('\n');
}

async function checkUpdate() {
  const local = readVersion(versionPath());
  if (!local) {
    console.log('[comsol-ai] update check skipped (no local VERSION)');
    return { status: 'skip' };
  }
  const url = process.env.COMSOL_SKILL_UPDATE_URL || DEFAULT_REMOTE;
  let remote;
  try {
    remote = await loadRemote(url, 3000);
  } catch (err) {
    console.log('[comsol-ai] update check skipped (' + err.message + ')');
    return { status: 'skip', local };
  }
  if (compareVersions(local, remote) < 0) {
    console.log('[comsol-ai] a newer version is available: ' + local + ' → ' + remote);
    console.log(upgradeHint());
    return { status: 'outdated', local, remote };
  }
  console.log('[comsol-ai] skill is up to date (' + local + ')');
  return { status: 'ok', local, remote };
}

module.exports = {
  readVersion,
  parseVersion,
  compareVersions,
  checkUpdate,
  versionPath,
  skillRoot,
  upgradeHint,
};

if (require.main === module) {
  checkUpdate().then(
    () => process.exit(0),
    () => process.exit(0)
  );
}
