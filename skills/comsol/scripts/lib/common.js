'use strict';

/**
 * Shared metadata, version utilities, target discovery, and HTTP/FS helpers
 * used by the standalone skill scripts and the repository installer.
 * Zero external dependencies (Node >= 16 built-ins only).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');

const SKILL_NAME = 'comsol';
const REPO_SLUG = '2p1c/comsol-skills';
const DEFAULT_BRANCH = 'master';
const NPM_PACKAGE = '@2p1c/comsol-ai';
const RELEASES_URL = `https://github.com/${REPO_SLUG}/releases`;
const ARCHIVE_URL = `https://codeload.github.com/${REPO_SLUG}/tar.gz/refs/heads/${DEFAULT_BRANCH}`;
const USER_AGENT = 'comsol-ai-skill';
const DEFAULT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const IGNORED_NAMES = new Set(['.DS_Store', 'Thumbs.db']);

const REMOTE_VERSION_SOURCES = [
  {
    name: 'github-raw',
    url: `https://raw.githubusercontent.com/${REPO_SLUG}/${DEFAULT_BRANCH}/skills/${SKILL_NAME}/VERSION`,
    type: 'text',
  },
  {
    name: 'jsdelivr',
    url: `https://cdn.jsdelivr.net/gh/${REPO_SLUG}@${DEFAULT_BRANCH}/skills/${SKILL_NAME}/VERSION`,
    type: 'text',
  },
  {
    name: 'npm',
    url: `https://registry.npmjs.org/${NPM_PACKAGE}/latest`,
    type: 'npm-json',
  },
];

function homeDir() {
  return process.env.COMSOL_SKILL_HOME || os.homedir();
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

function knownTargets(home) {
  const baseHome = home || homeDir();
  const claudeRoot = process.env.CLAUDE_CONFIG_DIR || path.join(baseHome, '.claude');
  const codexRoot = process.env.CODEX_HOME || path.join(baseHome, '.codex');
  const dshRoot = process.env.DSH_HOME || path.join(baseHome, '.dsh');

  return [
    {
      name: 'agents (shared)',
      detect: true,
      dir: path.join(baseHome, '.agents', 'skills', SKILL_NAME),
    },
    {
      name: 'Claude Code',
      detect: claudeRoot,
      dir: path.join(claudeRoot, 'skills', SKILL_NAME),
    },
    {
      name: 'Cursor',
      detect: path.join(baseHome, '.cursor'),
      dir: path.join(baseHome, '.cursor', 'skills', SKILL_NAME),
    },
    {
      name: 'Codex',
      detect: codexRoot,
      dir: path.join(codexRoot, 'skills', SKILL_NAME),
    },
    {
      name: 'Pi',
      detect: path.join(baseHome, '.pi', 'agent'),
      dir: path.join(baseHome, '.pi', 'agent', 'skills', SKILL_NAME),
    },
    {
      name: 'DeepSeek Harness',
      detect: dshRoot,
      dir: path.join(dshRoot, 'skills', SKILL_NAME),
    },
  ];
}

function detectInstallTargets(home) {
  return knownTargets(home).filter((t) => t.detect === true || fs.existsSync(t.detect));
}

function canonicalPath(p) {
  const resolved = path.resolve(p);
  try {
    return fs.realpathSync(resolved);
  } catch {
    return resolved;
  }
}

function findInstalledCopies(home) {
  const seen = new Set();
  const copies = [];
  for (const target of knownTargets(home)) {
    if (!fs.existsSync(target.dir)) {
      continue;
    }
    const resolved = canonicalPath(target.dir);
    if (seen.has(resolved)) {
      continue;
    }
    seen.add(resolved);
    copies.push({
      name: target.name,
      dir: resolved,
      version: readVersion(path.join(resolved, 'VERSION')),
    });
  }
  return copies;
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const ent of entries) {
    if (IGNORED_NAMES.has(ent.name)) {
      continue;
    }
    const srcPath = path.join(src, ent.name);
    const dstPath = path.join(dst, ent.name);
    if (ent.isDirectory()) {
      copyDir(srcPath, dstPath);
    } else if (ent.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
      try {
        const mode = fs.statSync(srcPath).mode & 0o777;
        fs.chmodSync(dstPath, mode);
      } catch {
        // Ignore chmod errors on platforms/filesystems that do not support POSIX modes.
      }
    }
  }
}

function httpGetText(url, timeoutMs, maxRedirects) {
  const remaining = typeof maxRedirects === 'number' ? maxRedirects : 5;
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (remaining <= 0) {
          reject(new Error('too many redirects'));
          return;
        }
        const nextUrl = new URL(res.headers.location, url).toString();
        httpGetText(nextUrl, timeoutMs, remaining - 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error('HTTP ' + res.statusCode));
        return;
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => resolve(data));
      res.on('error', reject);
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function httpDownloadFile(url, destPath, timeoutMs, maxRedirects) {
  const remaining = typeof maxRedirects === 'number' ? maxRedirects : 5;
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https:') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        if (remaining <= 0) {
          reject(new Error('too many redirects'));
          return;
        }
        const nextUrl = new URL(res.headers.location, url).toString();
        httpDownloadFile(nextUrl, destPath, timeoutMs, remaining - 1).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error('HTTP ' + res.statusCode));
        return;
      }
      const out = fs.createWriteStream(destPath);
      res.pipe(out);
      out.on('finish', () => out.close(() => resolve(destPath)));
      out.on('error', (err) => {
        out.destroy();
        reject(err);
      });
      res.on('error', (err) => {
        out.destroy();
        reject(err);
      });
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function cacheFilePath() {
  return (
    process.env.COMSOL_SKILL_CACHE_FILE ||
    path.join(os.tmpdir(), 'comsol-ai-update-cache.json')
  );
}

function readUpdateCache(ttlMs) {
  const ttl =
    typeof ttlMs === 'number'
      ? ttlMs
      : Number(process.env.COMSOL_SKILL_CACHE_TTL_MS || DEFAULT_CACHE_TTL_MS);
  try {
    const raw = fs.readFileSync(cacheFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.checkedAt !== 'number' || !parsed.remote) {
      return null;
    }
    if (Date.now() - parsed.checkedAt > ttl) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeUpdateCache(entry) {
  try {
    const file = cacheFilePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(
      file,
      JSON.stringify({ checkedAt: Date.now(), ...entry }, null, 2) + '\n',
      'utf8'
    );
  } catch {
    // Non-fatal: cache write errors must never break skill commands.
  }
}

function upgradeHint() {
  return [
    'Upgrade (will not overwrite existing files unless you run update or set FORCE_INSTALL=1):',
    '  in-place:    node scripts/update-skill.js --all   (from the skill directory)',
    `  npm:         FORCE_INSTALL=1 npm install ${NPM_PACKAGE}@latest`,
    '  git:         git pull && node scripts/install-skill.js --force',
    `  skills CLI:  npx skills add ${REPO_SLUG} -g`,
    '  Claude Code: /plugin marketplace update',
    `  changelog:   ${RELEASES_URL}`,
  ].join('\n');
}

module.exports = {
  SKILL_NAME,
  REPO_SLUG,
  DEFAULT_BRANCH,
  NPM_PACKAGE,
  RELEASES_URL,
  ARCHIVE_URL,
  DEFAULT_CACHE_TTL_MS,
  IGNORED_NAMES,
  REMOTE_VERSION_SOURCES,
  homeDir,
  readVersion,
  parseVersion,
  compareVersions,
  knownTargets,
  detectInstallTargets,
  canonicalPath,
  findInstalledCopies,
  copyDir,
  httpGetText,
  httpDownloadFile,
  cacheFilePath,
  readUpdateCache,
  writeUpdateCache,
  upgradeHint,
};
