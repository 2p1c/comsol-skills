# COMSOL AI

[English](README.md) | [中文](README_zh.md) | [Español](README_es.md) | [日本語](README_ja.md)

COMSOL Multiphysics Agent Skill — package-free Java over `mphserver` (auto-started if not running), with geometry built from a model card.

Works with Cursor, Claude Code, Codex, Antigravity, Pi, DeepSeek Harness, and any client that reads `SKILL.md`.

> **Version**: 2.1.0

## How it works

![COMSOL AI Client-Server Architecture](docs/assets/architecture.svg)

![Model-Card Build Pipeline](docs/assets/model-card-pipeline.svg?v=2)

## Install

### Paste into your Agent (Recommended)

```text
Please install the COMSOL skill from https://github.com/2p1c/comsol-skills: shallow-clone it into a temporary directory (do not clone into my current workspace), run `node scripts/install-skill.js`, verify the installed VERSION with `node ~/.agents/skills/comsol/scripts/check-update.js`, and remove the temporary directory. If an existing copy is older, ask me before running with `--force`.
```

### Git

```bash
git clone https://github.com/2p1c/comsol-skills.git
cd comsol-skills
node scripts/install-skill.js
```

### npm

```bash
npm install @2p1c/comsol-ai
```

### Claude Code (`/plugin`)

```bash
/plugin marketplace add 2p1c/comsol-skills
/plugin install comsol@comsol-skills
```

### Codex (`$skill-installer`)

```text
$skill-installer install https://github.com/2p1c/comsol-skills/tree/master/skills/comsol
```

### `npx skills`

```bash
npx skills add 2p1c/comsol-skills -g
```

## Updates

Installed copies are never overwritten automatically; the skill notifies you when a newer version is available. To update all installed copies in place:

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

## Prerequisites

- COMSOL Multiphysics 6.2+ (no Python package needed)
- `mphserver` — started and monitored automatically via `scripts/ensure-server.sh` / `scripts/run-java.sh` when not already listening (first-time use requires saving a COMSOL server login once)

## Repository structure

```
skills/comsol/                  # Self-contained Agent Skill
├── VERSION                     # Single source of truth for version
├── SKILL.md                    # Skill instructions
├── model-card.md               # Model-card rules & blank schema
├── examples/layer-stack.md     # Example filled card
└── scripts/
    ├── ensure-server.sh        # Start, monitor, and stop mphserver
    ├── run-java.sh             # comsol compile + bundled JRE
    ├── check-update.js         # Notify-only update checker
    ├── update-skill.js         # Opt-in in-place updater
    └── lib/common.js           # Shared helpers
.claude-plugin/                 # Claude Code plugin manifests
scripts/                        # Installer, version/link checks, and tests
docs/assets/                    # Architecture & pipeline diagrams
```

## Star History

<a href="https://www.star-history.com/#2p1c/comsol-skills&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
  </picture>
</a>

## Changelog

### v2.1.0 (2026-12-04)

- Add `skills/comsol/scripts/ensure-server.sh` (`start|status|stop`) to automatically start and monitor `mphserver` when not already listening
- Wire `run-java.sh` to auto-start `mphserver` by default (`COMSOL_AUTO_START_SERVER=0` to disable)
- Simplify README and add copy-paste Agent install prompt

### v2.0.1 (2026-12-03)

- Add multi-source update check fallback, 24h cached notifications, stale-copy detection, and opt-in `update-skill.js`
- Clean up unused `ultra2thin/` directory, normalize repo URLs, and add diagrams & Star History

### v2.0.0 (2026-11-24)

- Replace the mph Python skill with a package-free Java client-server skill driven by a model card

<details>
<summary>Earlier versions (v1.0.0 – v1.4.0)</summary>

- **v1.4.0 (2026-09-10)**: Notify-only update check, multi-agent install, version-sync CI
- **v1.3.0 (2026-05-12)**: Wave-field animation, 3-layer mesh, client API fixes
- **v1.2.0 (2026-05-11)**: `comsolbatch` solve mode, `--build-only` / `--config` flags
- **v1.1.0 (2026-05-11)**: Bilingual README, Claude Code marketplace structure
- **v1.0.1 (2026-05-11)**: Selection, probe, and material property fixes
- **v1.0.0 (2026-05-11)**: Initial release

</details>
