#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const checkUpdate = path.join(root, 'skills', 'comsol', 'scripts', 'check-update.js');
const updateSkill = path.join(root, 'skills', 'comsol', 'scripts', 'update-skill.js');
const installSkill = path.join(root, 'scripts', 'install-skill.js');

function fail(msg) {
  console.error('FAIL: ' + msg);
  process.exit(1);
}

function run(script, env, args, expectFailure) {
  const result = spawnSync(process.execPath, [script, ...(args || [])], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
  const combined = (result.stdout || '') + (result.stderr || '');
  if (expectFailure) {
    if (result.status === 0) {
      fail(script + ' unexpectedly succeeded\n' + combined);
    }
    return combined;
  }
  if (result.status !== 0) {
    fail(script + ' exited ' + result.status + '\n' + combined);
  }
  return combined;
}

const sourceVersion = fs.readFileSync(path.join(root, 'skills', 'comsol', 'VERSION'), 'utf8').trim();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'comsol-skill-test-'));

try {
  const localVer = path.join(tmp, 'local-VERSION');
  const remoteVer = path.join(tmp, 'remote-VERSION');
  const cacheFile = path.join(tmp, 'update-cache.json');
  fs.writeFileSync(localVer, '1.4.0\n');
  fs.writeFileSync(remoteVer, '1.5.0\n');

  // 1. Outdated notice
  let out = run(checkUpdate, {
    COMSOL_SKILL_VERSION_FILE: localVer,
    COMSOL_SKILL_UPDATE_URL: remoteVer,
    COMSOL_SKILL_CACHE_FILE: cacheFile,
  });
  if (!out.includes('newer version is available: 1.4.0 → 1.5.0')) {
    fail('expected outdated notice, got:\n' + out);
  }

  // 2. Cached mode uses fresh cache even if remote file is gone
  fs.unlinkSync(remoteVer);
  out = run(
    checkUpdate,
    {
      COMSOL_SKILL_VERSION_FILE: localVer,
      COMSOL_SKILL_UPDATE_URL: remoteVer,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--cached']
  );
  if (!out.includes('newer version is available: 1.4.0 → 1.5.0')) {
    fail('expected cached outdated notice, got:\n' + out);
  }

  // 3. Cached mode respects opt-out env
  out = run(
    checkUpdate,
    {
      COMSOL_SKILL_VERSION_FILE: localVer,
      COMSOL_SKILL_UPDATE_URL: remoteVer,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
      COMSOL_SKILL_NO_UPDATE_CHECK: '1',
    },
    ['--cached']
  );
  if (out.trim() !== '') {
    fail('expected empty output when COMSOL_SKILL_NO_UPDATE_CHECK=1, got:\n' + out);
  }

  // 4. Up-to-date notice & silent cached up-to-date
  fs.writeFileSync(remoteVer, '1.4.0\n');
  out = run(checkUpdate, {
    COMSOL_SKILL_VERSION_FILE: localVer,
    COMSOL_SKILL_UPDATE_URL: remoteVer,
    COMSOL_SKILL_CACHE_FILE: cacheFile,
  });
  if (!out.includes('skill is up to date (1.4.0)')) {
    fail('expected up-to-date notice, got:\n' + out);
  }

  out = run(
    checkUpdate,
    {
      COMSOL_SKILL_VERSION_FILE: localVer,
      COMSOL_SKILL_UPDATE_URL: remoteVer,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--cached']
  );
  if (out.trim() !== '') {
    fail('expected silent output in --cached mode when up to date, got:\n' + out);
  }

  // 5. JSON output mode
  out = run(
    checkUpdate,
    {
      COMSOL_SKILL_VERSION_FILE: localVer,
      COMSOL_SKILL_UPDATE_URL: remoteVer,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--json']
  );
  const parsed = JSON.parse(out);
  if (parsed.status !== 'ok' || parsed.local !== '1.4.0' || parsed.remote !== '1.4.0') {
    fail('unexpected --json payload:\n' + out);
  }

  // 6. Install --check does not write files
  const fakeHome = path.join(tmp, 'home');
  fs.mkdirSync(fakeHome, { recursive: true });
  const shared = path.join(fakeHome, '.agents', 'skills', 'comsol');

  out = run(
    installSkill,
    {
      COMSOL_SKILL_HOME: fakeHome,
      COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
      FORCE_INSTALL: '',
    },
    ['--check']
  );
  if (fs.existsSync(shared) || !out.includes('not installed')) {
    fail('--check should not create target directory\n' + out);
  }

  // 7. First install copies full self-contained skill
  out = run(installSkill, {
    COMSOL_SKILL_HOME: fakeHome,
    COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
    FORCE_INSTALL: '',
  });
  for (const rel of [
    'SKILL.md',
    'VERSION',
    path.join('scripts', 'check-update.js'),
    path.join('scripts', 'update-skill.js'),
    path.join('scripts', 'run-java.sh'),
    path.join('scripts', 'lib', 'common.js'),
  ]) {
    if (!fs.existsSync(path.join(shared, rel))) {
      fail('first install missing ' + rel + '\n' + out);
    }
  }

  // 8. Older install is skipped without FORCE_INSTALL / --force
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

  // 9. --force overwrites older install (cross-platform alternative to FORCE_INSTALL=1)
  out = run(
    installSkill,
    {
      COMSOL_SKILL_HOME: fakeHome,
      COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
      FORCE_INSTALL: '',
    },
    ['--force']
  );
  if (fs.readFileSync(path.join(shared, 'VERSION'), 'utf8').trim() !== sourceVersion) {
    fail('--force did not overwrite VERSION\n' + out);
  }

  // 10. Missing VERSION file does not delete dest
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

  // 11. Multi-agent target detection (Cursor) + FORCE_INSTALL=1
  fs.mkdirSync(path.join(fakeHome, '.cursor'), { recursive: true });
  out = run(installSkill, {
    COMSOL_SKILL_HOME: fakeHome,
    COMSOL_SKILL_SKIP_REMOTE_CHECK: '1',
    FORCE_INSTALL: '1',
  });
  const cursorDir = path.join(fakeHome, '.cursor', 'skills', 'comsol');
  if (!fs.existsSync(path.join(cursorDir, 'SKILL.md'))) {
    fail('detected Cursor but did not install to ~/.cursor/skills/comsol\n' + out);
  }

  // 12. Stale sibling detection from installed shared copy
  fs.writeFileSync(path.join(cursorDir, 'VERSION'), '1.4.0\n');
  fs.writeFileSync(remoteVer, sourceVersion + '\n');
  out = run(path.join(shared, 'scripts', 'check-update.js'), {
    COMSOL_SKILL_HOME: fakeHome,
    COMSOL_SKILL_UPDATE_URL: remoteVer,
    COMSOL_SKILL_CACHE_FILE: cacheFile,
  });
  if (!out.includes('other installed copies are behind') || !out.includes('Cursor: 1.4.0')) {
    fail('expected stale sibling warning for Cursor, got:\n' + out);
  }

  // 13. update-skill.js refuses to overwrite git repo checkout without --all
  out = run(updateSkill, {
    COMSOL_SKILL_HOME: fakeHome,
    COMSOL_SKILL_UPDATE_SOURCE: path.join(root, 'skills', 'comsol'),
  });
  if (!out.includes('refusing to overwrite source files')) {
    fail('expected git repo protection message, got:\n' + out);
  }

  // 14. update-skill.js --dry-run does not modify files
  const stagedNew = path.join(tmp, 'staged-new');
  fs.cpSync(path.join(root, 'skills', 'comsol'), stagedNew, { recursive: true });
  fs.writeFileSync(path.join(stagedNew, 'VERSION'), '9.9.9\n');

  out = run(
    path.join(shared, 'scripts', 'update-skill.js'),
    {
      COMSOL_SKILL_HOME: fakeHome,
      COMSOL_SKILL_UPDATE_SOURCE: stagedNew,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--all', '--dry-run']
  );
  if (!out.includes('dry-run') || !out.includes('9.9.9')) {
    fail('expected dry-run summary, got:\n' + out);
  }
  if (fs.readFileSync(path.join(cursorDir, 'VERSION'), 'utf8').trim() !== '1.4.0') {
    fail('--dry-run should not modify files');
  }

  // 15. update-skill.js --all updates both shared and Cursor copies cleanly
  out = run(
    path.join(shared, 'scripts', 'update-skill.js'),
    {
      COMSOL_SKILL_HOME: fakeHome,
      COMSOL_SKILL_UPDATE_SOURCE: stagedNew,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--all']
  );
  if (
    fs.readFileSync(path.join(shared, 'VERSION'), 'utf8').trim() !== '9.9.9' ||
    fs.readFileSync(path.join(cursorDir, 'VERSION'), 'utf8').trim() !== '9.9.9'
  ) {
    fail('update-skill.js --all did not update all copies\n' + out);
  }

  // 16. Invalid staged source fails cleanly without corrupting installed copy
  const badStage = path.join(tmp, 'bad-stage');
  fs.mkdirSync(badStage, { recursive: true });
  fs.writeFileSync(path.join(badStage, 'VERSION'), '10.0.0\n');
  run(
    path.join(shared, 'scripts', 'update-skill.js'),
    {
      COMSOL_SKILL_HOME: fakeHome,
      COMSOL_SKILL_UPDATE_SOURCE: badStage,
      COMSOL_SKILL_CACHE_FILE: cacheFile,
    },
    ['--all'],
    true
  );
  if (fs.readFileSync(path.join(shared, 'VERSION'), 'utf8').trim() !== '9.9.9') {
    fail('failed update should not corrupt existing installation');
  }

  console.log('[comsol-ai] install and update checks passed (16 scenarios)');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
