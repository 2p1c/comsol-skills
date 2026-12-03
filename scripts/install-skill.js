#!/usr/bin/env node
/**
 * Post-install: registers the comsol skill for Agent Skills-compatible clients.
 *
 * Always copies to ~/.agents/skills/comsol (shared convention).
 * Also copies to an agent's native global path when that agent is detected.
 *
 * If a target already exists it is left untouched. Compare VERSION and print
 * an upgrade hint instead. Pass --force or set FORCE_INSTALL=1 to overwrite.
 * Pass --check to inspect installed targets without modifying files.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const {
  SKILL_NAME,
  homeDir,
  readVersion,
  compareVersions,
  detectInstallTargets,
  copyDir,
  upgradeHint,
} = require(path.resolve(__dirname, '..', 'skills', 'comsol', 'scripts', 'lib', 'common.js'));
const { checkUpdate } = require(
  path.resolve(__dirname, '..', 'skills', 'comsol', 'scripts', 'check-update.js')
);

function skillSource() {
  return path.resolve(__dirname, '..', 'skills', SKILL_NAME);
}

function sourceVersion() {
  return readVersion(path.join(skillSource(), 'VERSION'));
}

function destVersion(dst) {
  return readVersion(path.join(dst, 'VERSION'));
}

function installTargets() {
  return detectInstallTargets(homeDir());
}

function installOne(src, pkgVer, target, options) {
  const opts = options || {};
  const dst = target.dir;
  const force = Boolean(opts.force || process.env.FORCE_INSTALL === '1');
  const checkOnly = Boolean(opts.checkOnly);

  if (fs.existsSync(dst) && !force) {
    const have = destVersion(dst);
    const cmp = have ? compareVersions(have, pkgVer) : -1;
    if (!have || (pkgVer && cmp < 0)) {
      console.log(
        '[comsol-ai] ' +
          target.name +
          ': ' +
          (have || 'unknown') +
          ' installed at ' +
          dst +
          ' (package is ' +
          pkgVer +
          ') — skipping overwrite'
      );
      return { status: 'outdated', target, have, pkgVer };
    }
    if (have && pkgVer && cmp > 0) {
      console.log(
        '[comsol-ai] ' +
          target.name +
          ': local ' +
          have +
          ' is newer than package ' +
          pkgVer +
          ' — leaving ' +
          dst
      );
      return { status: 'newer', target, have, pkgVer };
    }
    console.log(
      '[comsol-ai] ' +
        target.name +
        ': already present at ' +
        dst +
        (have ? ' (' + have + ')' : '') +
        ' — skipping (pass --force or set FORCE_INSTALL=1 to overwrite)'
    );
    return { status: 'current', target, have, pkgVer };
  }

  if (checkOnly) {
    const action = fs.existsSync(dst) ? 'would overwrite' : 'not installed';
    console.log('[comsol-ai] ' + target.name + ': ' + action + ' (' + dst + ')');
    return { status: 'pending', target, pkgVer };
  }

  if (fs.existsSync(dst) && force) {
    console.log('[comsol-ai] overwriting ' + dst);
    fs.rmSync(dst, { recursive: true, force: true });
  }

  copyDir(src, dst);
  console.log('[comsol-ai] ' + target.name + ': installed ' + (pkgVer || '') + ' → ' + dst);
  return { status: 'installed', target, pkgVer };
}

function parseCliArgs(argv) {
  const args = new Set(argv);
  return {
    force: args.has('--force') || args.has('-f'),
    checkOnly: args.has('--check'),
  };
}

async function main(argv) {
  const opts = parseCliArgs(argv || process.argv.slice(2));
  const src = skillSource();
  if (!fs.existsSync(src)) {
    console.warn('[comsol-ai] Skill source not found at ' + src + ' — skipping install.');
    return;
  }

  const pkgVer = sourceVersion();
  let sawOutdated = false;
  for (const target of installTargets()) {
    try {
      const res = installOne(src, pkgVer, target, opts);
      if (res && res.status === 'outdated') {
        sawOutdated = true;
      }
    } catch (err) {
      console.warn('[comsol-ai] ' + target.name + ': install skipped (' + err.message + ')');
    }
  }

  if (sawOutdated) {
    console.log(upgradeHint());
  }

  if (process.env.COMSOL_SKILL_SKIP_REMOTE_CHECK !== '1') {
    await checkUpdate();
  }
}

module.exports = { installTargets, installOne, skillSource, homeDir, parseCliArgs };

if (require.main === module) {
  main().then(
    () => process.exit(0),
    (err) => {
      console.warn('[comsol-ai] install finished with a warning: ' + err.message);
      process.exit(0);
    }
  );
}
