#!/usr/bin/env node
'use strict';

/**
 * Explicit, opt-in updater for installed copies of the comsol skill.
 * Never runs automatically. Validates the downloaded payload in a staging
 * directory and rolls back on error.
 *
 * Usage:
 *   node scripts/update-skill.js [--all] [--force] [--dry-run]
 *
 * Flags:
 *   --all      Update all detected installed skill copies across agents
 *   --force    Reinstall even if local VERSION matches remote
 *   --dry-run  Print planned updates without modifying files
 *
 * Env:
 *   COMSOL_SKILL_ARCHIVE_URL    Override GitHub tarball URL
 *   COMSOL_SKILL_UPDATE_SOURCE  Use a local skill directory instead of downloading
 *   COMSOL_SKILL_UPDATE_URL     Override remote VERSION URL / local file path
 *   COMSOL_SKILL_HOME           Override home directory (used with --all)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  SKILL_NAME,
  ARCHIVE_URL,
  RELEASES_URL,
  readVersion,
  compareVersions,
  canonicalPath,
  findInstalledCopies,
  copyDir,
  httpDownloadFile,
  writeUpdateCache,
} = require('./lib/common');
const { fetchRemoteVersion, skillRoot } = require('./check-update');

function isInsideGitRepo(dir) {
  const repoRoot = path.resolve(dir, '..', '..');
  return fs.existsSync(path.join(repoRoot, '.git'));
}

function validateSkillDir(dir) {
  const skillMd = path.join(dir, 'SKILL.md');
  const verFile = path.join(dir, 'VERSION');
  if (!fs.existsSync(skillMd)) {
    throw new Error('staged skill is missing SKILL.md');
  }
  const version = readVersion(verFile);
  if (!version) {
    throw new Error('staged skill is missing a valid VERSION');
  }
  return version;
}

async function prepareStage(tmpDir) {
  const localSource = process.env.COMSOL_SKILL_UPDATE_SOURCE;
  if (localSource) {
    const resolved = path.resolve(localSource);
    const version = validateSkillDir(resolved);
    return { stageDir: resolved, stagedVersion: version };
  }

  const archiveUrl = process.env.COMSOL_SKILL_ARCHIVE_URL || ARCHIVE_URL;
  const tarPath = path.join(tmpDir, 'skill.tar.gz');
  const extractDir = path.join(tmpDir, 'extract');
  fs.mkdirSync(extractDir, { recursive: true });

  await httpDownloadFile(archiveUrl, tarPath, 15000);
  const res = spawnSync('tar', ['-xzf', tarPath, '-C', extractDir], { encoding: 'utf8' });
  if (res.error) {
    throw new Error('tar execution failed: ' + res.error.message);
  }
  if (res.status !== 0) {
    throw new Error('tar extraction failed: ' + (res.stderr || res.stdout || '').trim());
  }

  const topEntries = fs
    .readdirSync(extractDir, { withFileTypes: true })
    .filter((ent) => ent.isDirectory());
  if (topEntries.length === 0) {
    throw new Error('downloaded archive contained no root directory');
  }

  const candidate = path.join(extractDir, topEntries[0].name, 'skills', SKILL_NAME);
  if (!fs.existsSync(candidate)) {
    throw new Error('downloaded archive does not contain skills/' + SKILL_NAME);
  }
  const version = validateSkillDir(candidate);
  return { stageDir: candidate, stagedVersion: version };
}

function replaceTargetSafely(stageDir, targetDir) {
  const parent = path.dirname(targetDir);
  fs.mkdirSync(parent, { recursive: true });

  const hadExisting = fs.existsSync(targetDir);
  const backupDir = hadExisting
    ? path.join(parent, `.${path.basename(targetDir)}.bak-${process.pid}-${Date.now()}`)
    : null;

  try {
    if (hadExisting) {
      fs.renameSync(targetDir, backupDir);
    }
    copyDir(stageDir, targetDir);
    for (const sh of ['run-java.sh', 'ensure-server.sh']) {
      const shPath = path.join(targetDir, 'scripts', sh);
      if (fs.existsSync(shPath)) {
        try {
          fs.chmodSync(shPath, 0o755);
        } catch {
          // Ignore on filesystems without POSIX permissions.
        }
      }
    }
    validateSkillDir(targetDir);
    if (backupDir && fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
  } catch (err) {
    try {
      if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
      }
      if (backupDir && fs.existsSync(backupDir)) {
        fs.renameSync(backupDir, targetDir);
      }
    } catch {
      // Best-effort rollback.
    }
    throw err;
  }
}

function resolveTargets(opts) {
  const current = canonicalPath(skillRoot());
  const inGitRepo = isInsideGitRepo(current);
  const byDir = new Map();

  if (opts.all) {
    for (const copy of findInstalledCopies()) {
      byDir.set(copy.dir, copy);
    }
    if (!inGitRepo && !byDir.has(current)) {
      byDir.set(current, {
        name: 'current skill',
        dir: current,
        version: readVersion(path.join(current, 'VERSION')),
      });
    }
  } else if (inGitRepo) {
    return { inGitRepoOnly: true, targets: [] };
  } else {
    byDir.set(current, {
      name: 'current skill',
      dir: current,
      version: readVersion(path.join(current, 'VERSION')),
    });
  }

  return { inGitRepoOnly: false, targets: Array.from(byDir.values()) };
}

async function updateSkill(options) {
  const opts = options || {};
  const { inGitRepoOnly, targets } = resolveTargets(opts);

  if (inGitRepoOnly) {
    console.log(
      '[comsol-ai] running inside a git repository working tree; refusing to overwrite source files.'
    );
    console.log(
      '  Use `git pull && node scripts/install-skill.js --force` to update this checkout and installed copies,'
    );
    console.log('  or run `node skills/comsol/scripts/update-skill.js --all` to update installed agent copies.');
    return { status: 'skipped-git-repo', updated: [] };
  }

  if (targets.length === 0) {
    console.log('[comsol-ai] no installed skill directories found to update.');
    return { status: 'no-targets', updated: [] };
  }

  let remote;
  let source;
  if (process.env.COMSOL_SKILL_UPDATE_SOURCE && !process.env.COMSOL_SKILL_UPDATE_URL) {
    remote = validateSkillDir(path.resolve(process.env.COMSOL_SKILL_UPDATE_SOURCE));
    source = 'local-source';
  } else {
    const fetched = await fetchRemoteVersion(5000);
    remote = fetched.remote;
    source = fetched.source;
  }

  const pending = targets.filter(
    (t) => opts.force || !t.version || compareVersions(t.version, remote) < 0
  );

  if (pending.length === 0) {
    console.log('[comsol-ai] all target copies are already up to date (' + remote + ')');
    return { status: 'up-to-date', remote, updated: [] };
  }

  if (opts.dryRun) {
    console.log('[comsol-ai] dry-run: would update ' + pending.length + ' copy(s) to ' + remote + ':');
    for (const t of pending) {
      console.log('  - ' + t.name + ': ' + (t.version || 'unknown') + ' → ' + remote + ' (' + t.dir + ')');
    }
    return { status: 'dry-run', remote, planned: pending };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'comsol-skill-update-'));
  try {
    const { stageDir, stagedVersion } = await prepareStage(tmpDir);
    const updated = [];
    for (const t of pending) {
      replaceTargetSafely(stageDir, t.dir);
      updated.push({ ...t, from: t.version || 'unknown', to: stagedVersion });
      console.log(
        '[comsol-ai] updated ' + t.name + ': ' + (t.version || 'unknown') + ' → ' + stagedVersion + ' (' + t.dir + ')'
      );
    }
    if (!process.env.COMSOL_SKILL_UPDATE_URL || process.env.COMSOL_SKILL_CACHE_FILE) {
      writeUpdateCache({ remote: stagedVersion, source });
    }
    console.log('[comsol-ai] release notes: ' + RELEASES_URL);
    return { status: 'updated', remote: stagedVersion, updated };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function parseCliArgs(argv) {
  const args = new Set(argv);
  return {
    all: args.has('--all'),
    force: args.has('--force'),
    dryRun: args.has('--dry-run'),
  };
}

module.exports = { updateSkill, resolveTargets, validateSkillDir, replaceTargetSafely };

if (require.main === module) {
  updateSkill(parseCliArgs(process.argv.slice(2))).then(
    () => process.exit(0),
    (err) => {
      console.error('[comsol-ai] update failed: ' + err.message);
      process.exit(1);
    }
  );
}
