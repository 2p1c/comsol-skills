#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const checkUpdate = path.join(root, 'skills', 'comsol', 'scripts', 'check-update.js');
const installSkill = path.join(root, 'scripts', 'install-skill.js');

function fail(msg) {
  console.error('FAIL: ' + msg);
  process.exit(1);
}

function run(script, env) {
  const result = spawnSync(process.execPath, [script], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    fail(script + ' exited ' + result.status + '\n' + result.stdout + result.stderr);
  }
  return (result.stdout || '') + (result.stderr || '');
}

const sourceVersion = fs.readFileSync(path.join(root, 'skills', 'comsol', 'VERSION'), 'utf8').trim();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'comsol-skill-test-'));
const localVer = path.join(tmp, 'local-VERSION');
const remoteVer = path.join(tmp, 'remote-VERSION');
fs.writeFileSync(localVer, '1.4.0\n');
fs.writeFileSync(remoteVer, '1.5.0\n');

let out = run(checkUpdate, {
  COMSOL_SKILL_VERSION_FILE: localVer,
  COMSOL_SKILL_UPDATE_URL: remoteVer,
});
if (!out.includes('newer version is available: 1.4.0 → 1.5.0')) {
  fail('expected outdated notice, got:\n' + out);
}

fs.writeFileSync(remoteVer, '1.4.0\n');
out = run(checkUpdate, {
  COMSOL_SKILL_VERSION_FILE: localVer,
  COMSOL_SKILL_UPDATE_URL: remoteVer,
});
if (!out.includes('skill is up to date (1.4.0)')) {
  fail('expected up-to-date notice, got:\n' + out);
}

const fakeHome = path.join(tmp, 'home');
fs.mkdirSync(fakeHome, { recursive: true });
const shared = path.join(fakeHome, '.agents', 'skills', 'comsol');

out = run(installSkill, {
  COMSOL_SKILL_HOME: fakeHome,
  COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
  FORCE_INSTALL: '',
});
if (!fs.existsSync(path.join(shared, 'SKILL.md')) || !fs.existsSync(path.join(shared, 'VERSION'))) {
  fail('first install did not copy skill to ~/.agents/skills/comsol\n' + out);
}

fs.writeFileSync(path.join(shared, 'VERSION'), '1.0.0\n');
out = run(installSkill, {
  COMSOL_SKILL_HOME: fakeHome,
  COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
  FORCE_INSTALL: '',
});
if (!out.includes('1.0.0') || !out.includes('skipping overwrite')) {
  fail('expected skip+hint for older install, got:\n' + out);
}
if (fs.readFileSync(path.join(shared, 'VERSION'), 'utf8').trim() !== '1.0.0') {
  fail('older install was overwritten without FORCE_INSTALL');
}

out = run(installSkill, {
  COMSOL_SKILL_HOME: fakeHome,
  COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
  FORCE_INSTALL: '1',
});
if (fs.readFileSync(path.join(shared, 'VERSION'), 'utf8').trim() !== sourceVersion) {
  fail('FORCE_INSTALL did not overwrite VERSION\n' + out);
}

fs.unlinkSync(path.join(shared, 'VERSION'));
out = run(installSkill, {
  COMSOL_SKILL_HOME: fakeHome,
  COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
  FORCE_INSTALL: '',
});
if (!out.includes('unknown') || !out.includes('skipping overwrite')) {
  fail('expected hint when dest has no VERSION file, got:\n' + out);
}
if (!fs.existsSync(path.join(shared, 'SKILL.md'))) {
  fail('install without VERSION file should not delete the dest');
}

fs.mkdirSync(path.join(fakeHome, '.cursor'), { recursive: true });
out = run(installSkill, {
  COMSOL_SKILL_HOME: fakeHome,
  COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
  FORCE_INSTALL: '1',
});
const cursorDest = path.join(fakeHome, '.cursor', 'skills', 'comsol', 'SKILL.md');
if (!fs.existsSync(cursorDest)) {
  fail('detected Cursor but did not install to ~/.cursor/skills/comsol\n' + out);
}

fs.rmSync(tmp, { recursive: true, force: true });
console.log('[comsol-ai] install and update checks passed');
