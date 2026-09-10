#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function mustMatch(label, actual, expected) {
  if (actual !== expected) {
    throw new Error(label + ': expected ' + expected + ', got ' + actual);
  }
}

const expected = read('skills/comsol/VERSION').trim().split(/\s+/)[0];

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

console.log('[comsol-ai] versions in sync: ' + expected);
