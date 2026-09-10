#!/usr/bin/env node
/**
 * Post-install: registers the comsol skill for Agent Skills-compatible clients.
 *
 * Always copies to ~/.agents/skills/comsol (shared convention).
 * Also copies to an agent's native global path when that agent is detected.
 *
 * If a target already exists it is left untouched. Compare VERSION and print
 * an upgrade hint instead. Set FORCE_INSTALL=1 to overwrite.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const SKILL_NAME = 'comsol';
const { readVersion, compareVersions, checkUpdate, upgradeHint } = require(
  path.resolve(__dirname, '..', 'skills', 'comsol', 'scripts', 'check-update.js')
);

function homeDir() {
  return process.env.COMSOL_SKILL_HOME || os.homedir();
}

function skillSource() {
  return path.resolve(__dirname, '..', 'skills', 'comsol');
}

function sourceVersion() {
  return readVersion(path.join(skillSource(), 'VERSION'));
}

function destVersion(dst) {
  return readVersion(path.join(dst, 'VERSION'));
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const ent of entries) {
    const srcPath = path.join(src, ent.name);
    const dstPath = path.join(dst, ent.name);
    if (ent.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function installTargets() {
  const home = homeDir();
  const targets = [
    {
      name: 'agents (shared)',
      detect: true,
      dir: path.join(home, '.agents', 'skills', SKILL_NAME),
    },
  ];

  const optional = [
    {
      name: 'Claude Code',
      detect: process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'),
      dir: path.join(
        process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'),
        'skills',
        SKILL_NAME
      ),
    },
    {
      name: 'Cursor',
      detect: path.join(home, '.cursor'),
      dir: path.join(home, '.cursor', 'skills', SKILL_NAME),
    },
    {
      name: 'Codex',
      detect: process.env.CODEX_HOME || path.join(home, '.codex'),
      dir: path.join(
        process.env.CODEX_HOME || path.join(home, '.codex'),
        'skills',
        SKILL_NAME
      ),
    },
    {
      name: 'Pi',
      detect: path.join(home, '.pi', 'agent'),
      dir: path.join(home, '.pi', 'agent', 'skills', SKILL_NAME),
    },
    {
      name: 'DeepSeek Harness',
      detect: process.env.DSH_HOME || path.join(home, '.dsh'),
      dir: path.join(
        process.env.DSH_HOME || path.join(home, '.dsh'),
        'skills',
        SKILL_NAME
      ),
    },
  ];

  for (const t of optional) {
    if (t.detect === true || fs.existsSync(t.detect)) {
      targets.push(t);
    }
  }
  return targets;
}

function installOne(src, pkgVer, target) {
  const dst = target.dir;
  const force = process.env.FORCE_INSTALL === '1';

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
      console.log(upgradeHint());
    } else if (have && pkgVer && cmp > 0) {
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
    } else {
      console.log(
        '[comsol-ai] ' +
          target.name +
          ': already present at ' +
          dst +
          (have ? ' (' + have + ')' : '') +
          ' — skipping (set FORCE_INSTALL=1 to overwrite)'
      );
    }
    return;
  }

  if (fs.existsSync(dst) && force) {
    console.log('[comsol-ai] FORCE_INSTALL=1 — overwriting ' + dst);
    fs.rmSync(dst, { recursive: true, force: true });
  }

  copyDir(src, dst);
  console.log('[comsol-ai] ' + target.name + ': installed ' + (pkgVer || '') + ' → ' + dst);
}

async function main() {
  const src = skillSource();
  if (!fs.existsSync(src)) {
    console.warn('[comsol-ai] Skill source not found at ' + src + ' — skipping install.');
    return;
  }

  const pkgVer = sourceVersion();
  for (const target of installTargets()) {
    try {
      installOne(src, pkgVer, target);
    } catch (err) {
      console.warn('[comsol-ai] ' + target.name + ': install skipped (' + err.message + ')');
    }
  }

  if (process.env.COMSOL_SKILL_SKIP_REMOTE_CHECK !== '1') {
    await checkUpdate();
  }
}

module.exports = { installTargets, installOne, skillSource, homeDir };

if (require.main === module) {
  main().then(
    () => process.exit(0),
    (err) => {
      console.warn('[comsol-ai] install finished with a warning: ' + err.message);
      process.exit(0);
    }
  );
}
