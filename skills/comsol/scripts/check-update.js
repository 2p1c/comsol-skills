#!/usr/bin/env node
'use strict';

/**
 * Compare the installed skill VERSION with the latest published version.
 * Never modifies skill files. Always exits 0 so npm postinstall and run-java.sh
 * cannot fail.
 *
 * Flags:
 *   --cached   Use a 24h local cache; stay silent when up to date or offline.
 *   --json     Print machine-readable JSON status.
 *
 * Env:
 *   COMSOL_SKILL_VERSION_FILE      Local VERSION path override
 *   COMSOL_SKILL_UPDATE_URL        Remote VERSION URL or local file path override
 *   COMSOL_SKILL_NO_UPDATE_CHECK   Set to "1" to disable --cached checks
 *   COMSOL_SKILL_CACHE_FILE        Custom cache JSON path
 *   COMSOL_SKILL_CACHE_TTL_MS      Cache TTL in milliseconds (default 24h)
 */

const path = require('path');
const {
  REMOTE_VERSION_SOURCES,
  readVersion,
  parseVersion,
  compareVersions,
  canonicalPath,
  findInstalledCopies,
  httpGetText,
  readUpdateCache,
  writeUpdateCache,
  upgradeHint,
} = require('./lib/common');

function skillRoot() {
  return path.resolve(__dirname, '..');
}

function versionPath() {
  return process.env.COMSOL_SKILL_VERSION_FILE || path.join(skillRoot(), 'VERSION');
}

async function loadFromSource(source, timeoutMs) {
  if (!/^https?:\/\//i.test(source.url)) {
    const ver = readVersion(source.url);
    if (!ver) {
      throw new Error('unable to read version from ' + source.url);
    }
    return ver;
  }

  const body = await httpGetText(source.url, timeoutMs);
  if (source.type === 'npm-json') {
    const parsed = JSON.parse(body);
    if (!parsed || !parsed.version) {
      throw new Error('missing version field in npm response');
    }
    return String(parsed.version).trim();
  }
  const ver = body.trim().split(/\s+/)[0];
  if (!parseVersion(ver)) {
    throw new Error('invalid version payload');
  }
  return ver;
}

async function fetchRemoteVersion(timeoutMs) {
  const timeout = typeof timeoutMs === 'number' ? timeoutMs : 3000;
  const customUrl = process.env.COMSOL_SKILL_UPDATE_URL;

  if (customUrl) {
    const version = await loadFromSource({ name: 'custom', url: customUrl, type: 'text' }, timeout);
    return { remote: version, source: 'custom' };
  }

  let lastErr = null;
  for (const source of REMOTE_VERSION_SOURCES) {
    try {
      const version = await loadFromSource(source, timeout);
      if (parseVersion(version)) {
        return { remote: version, source: source.name };
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('all update sources failed');
}

function findStaleSiblings(referenceVersion) {
  if (process.env.COMSOL_SKILL_VERSION_FILE || !referenceVersion) {
    return [];
  }
  const currentRoot = canonicalPath(skillRoot());
  return findInstalledCopies().filter((copy) => {
    if (copy.dir === currentRoot) {
      return false;
    }
    return !copy.version || compareVersions(copy.version, referenceVersion) < 0;
  });
}

async function checkUpdate(options) {
  const opts = options || {};
  const cachedMode = Boolean(opts.cached);
  const jsonMode = Boolean(opts.json);
  const quiet = Boolean(opts.quiet || cachedMode || jsonMode);

  if (cachedMode && process.env.COMSOL_SKILL_NO_UPDATE_CHECK === '1') {
    return { status: 'disabled' };
  }

  const local = readVersion(versionPath());
  if (!local) {
    if (!quiet) {
      console.log('[comsol-ai] update check skipped (no local VERSION)');
    }
    return { status: 'skip' };
  }

  let remote = null;
  let source = null;
  let fromCache = false;

  if (cachedMode) {
    const cached = readUpdateCache();
    if (cached && parseVersion(cached.remote)) {
      remote = cached.remote;
      source = cached.source || 'cache';
      fromCache = true;
    }
  }

  if (!remote) {
    try {
      const fetched = await fetchRemoteVersion(3000);
      remote = fetched.remote;
      source = fetched.source;
      if (!process.env.COMSOL_SKILL_UPDATE_URL || process.env.COMSOL_SKILL_CACHE_FILE) {
        writeUpdateCache({ remote, source });
      }
    } catch (err) {
      if (!quiet) {
        console.log('[comsol-ai] update check skipped (' + err.message + ')');
      }
      return { status: 'skip', local, error: err.message };
    }
  }

  const targetVersion = compareVersions(local, remote) < 0 ? remote : local;
  const staleCopies = findStaleSiblings(targetVersion);
  const isOutdated = compareVersions(local, remote) < 0;

  if (jsonMode) {
    const result = {
      status: isOutdated ? 'outdated' : staleCopies.length > 0 ? 'stale-siblings' : 'ok',
      local,
      remote,
      source,
      cached: fromCache,
      staleCopies,
    };
    console.log(JSON.stringify(result, null, 2));
    return result;
  }

  if (isOutdated) {
    console.log('[comsol-ai] a newer version is available: ' + local + ' → ' + remote);
    console.log(upgradeHint());
  } else if (!cachedMode) {
    console.log('[comsol-ai] skill is up to date (' + local + ')');
  }

  if (staleCopies.length > 0) {
    console.log('[comsol-ai] other installed copies are behind ' + targetVersion + ':');
    for (const copy of staleCopies) {
      console.log('  - ' + copy.name + ': ' + (copy.version || 'unknown') + ' at ' + copy.dir);
    }
    if (!isOutdated) {
      console.log('  Run `node scripts/update-skill.js --all` from the skill directory to sync all copies.');
    }
  }

  return {
    status: isOutdated ? 'outdated' : staleCopies.length > 0 ? 'stale-siblings' : 'ok',
    local,
    remote,
    source,
    cached: fromCache,
    staleCopies,
  };
}

function parseCliArgs(argv) {
  const args = new Set(argv);
  return {
    cached: args.has('--cached'),
    json: args.has('--json'),
  };
}

module.exports = {
  readVersion,
  parseVersion,
  compareVersions,
  checkUpdate,
  fetchRemoteVersion,
  findStaleSiblings,
  versionPath,
  skillRoot,
  upgradeHint,
};

if (require.main === module) {
  checkUpdate(parseCliArgs(process.argv.slice(2))).then(
    () => process.exit(0),
    () => process.exit(0)
  );
}
