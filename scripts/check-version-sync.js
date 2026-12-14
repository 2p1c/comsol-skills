#!/usr/bin/env node
'use strict';

/**
 * Repository integrity check:
 * - Version sync across VERSION, package.json, SKILL.md, plugin manifests, and READMEs
 * - Repository URL consistency in package.json
 * - Relative markdown links resolve to existing files
 * - No OS junk files inside skills/
 * - Shell syntax check on skills/comsol/scripts/run-java.sh
 */

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  REPO_SLUG,
  IGNORED_NAMES,
  parseVersion,
} = require('../skills/comsol/scripts/lib/common');

const root = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function mustMatch(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(label + ': expected ' + expected + ', got ' + actual);
  }
}

function checkVersionSync() {
  const expected = read('skills/comsol/VERSION').trim().split(/\s+/)[0];
  if (!parseVersion(expected)) {
    throw new Error('skills/comsol/VERSION is not valid semver: ' + expected);
  }

  const pkg = JSON.parse(read('package.json'));
  mustMatch('package.json version', pkg.version, expected);

  const skill = read('skills/comsol/SKILL.md');
  const skillVer = (skill.match(/version:\s*"([^"]+)"/) || [])[1];
  mustMatch('SKILL.md metadata.version', skillVer, expected);

  const market = JSON.parse(read('.claude-plugin/marketplace.json'));
  mustMatch('marketplace.json metadata.version', market.metadata.version, expected);
  const pluginEntry = market.plugins && market.plugins[0];
  mustMatch('marketplace.json plugins[0].version', pluginEntry && pluginEntry.version, expected);

  const plugin = JSON.parse(read('.claude-plugin/plugin.json'));
  mustMatch('plugin.json version', plugin.version, expected);

  const readme = read('README.md');
  const readmeVer = (readme.match(/> \*\*Version\*\*: ([0-9.]+)/) || [])[1];
  mustMatch('README.md Version', readmeVer, expected);

  const readmeZh = read('README_zh.md');
  const readmeZhVer = (readmeZh.match(/> \*\*版本\*\*: ([0-9.]+)/) || [])[1];
  mustMatch('README_zh.md 版本', readmeZhVer, expected);

  const readmeEs = read('README_es.md');
  const readmeEsVer = (readmeEs.match(/> \*\*Versión\*\*: ([0-9.]+)/) || [])[1];
  mustMatch('README_es.md Versión', readmeEsVer, expected);

  const readmeJa = read('README_ja.md');
  const readmeJaVer = (readmeJa.match(/> \*\*バージョン\*\*: ([0-9.]+)/) || [])[1];
  mustMatch('README_ja.md バージョン', readmeJaVer, expected);

  return { expected, pkg };
}

function checkPackageUrls(pkg) {
  mustMatch('package.json homepage', pkg.homepage, `https://github.com/${REPO_SLUG}`);
  mustMatch(
    'package.json repository.url',
    pkg.repository && pkg.repository.url,
    `git+https://github.com/${REPO_SLUG}.git`
  );
  mustMatch(
    'package.json bugs.url',
    pkg.bugs && pkg.bugs.url,
    `https://github.com/${REPO_SLUG}/issues`
  );
}

function checkMarkdownLinks(relFiles) {
  const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
  for (const rel of relFiles) {
    const absFile = path.join(root, rel);
    const content = fs.readFileSync(absFile, 'utf8');
    // Strip fenced code blocks before scanning links.
    const stripped = content.replace(/```[\s\S]*?```/g, '');
    let match;
    while ((match = linkRe.exec(stripped)) !== null) {
      const target = match[1].trim().split('#')[0].split('?')[0];
      if (!target || /^(https?:|mailto:|#)/i.test(target)) {
        continue;
      }
      const resolved = path.resolve(path.dirname(absFile), target);
      if (!fs.existsSync(resolved)) {
        throw new Error(`broken relative link in ${rel}: ${target}`);
      }
    }
  }
}

function checkNoJunkInSkills(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_NAMES.has(ent.name)) {
      throw new Error('unexpected OS junk file in skills/: ' + path.join(dir, ent.name));
    }
    if (ent.isDirectory()) {
      checkNoJunkInSkills(path.join(dir, ent.name));
    }
  }
}

function checkShellSyntax() {
  for (const name of ['run-java.sh', 'ensure-server.sh']) {
    const scriptPath = path.join(root, 'skills', 'comsol', 'scripts', name);
    const res = spawnSync('bash', ['-n', scriptPath], { encoding: 'utf8' });
    if (res.error && res.error.code === 'ENOENT') {
      return;
    }
    if (res.status !== 0) {
      throw new Error(name + ' syntax check failed:\n' + (res.stderr || res.stdout));
    }
  }
}

const { expected, pkg } = checkVersionSync();
checkPackageUrls(pkg);
checkMarkdownLinks([
  'README.md',
  'README_zh.md',
  'README_es.md',
  'README_ja.md',
  'skills/comsol/SKILL.md',
  'skills/comsol/model-card.md',
  'skills/comsol/examples/layer-stack.md',
]);
checkNoJunkInSkills(path.join(root, 'skills'));
checkShellSyntax();

console.log('[comsol-ai] versions, links, and skill structure verified: ' + expected);
