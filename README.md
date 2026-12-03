# COMSOL AI

[English](README.md) | [中文](README_zh.md)

COMSOL Multiphysics automation — package-free Java against an already running server. Geometry is built from a model card.

Works with Cursor, Claude Code, Codex, Pi, DeepSeek Harness, and any client that reads Agent Skills (`SKILL.md`).

> **Version**: 2.0.1

## How it works

### Client-server architecture

![COMSOL AI Client-Server Working Principle](docs/assets/architecture.svg)

### Model-card build pipeline

![Model-Card Driven Build Pipeline](docs/assets/model-card-pipeline.svg)

## Install

Pick one. All of them copy `skills/comsol` into agent skill directories; none overwrite an existing copy unless you pass `--force` or set `FORCE_INSTALL=1`.

### Easiest: Paste into your Agent (Recommended)

Copy and send this message to Cursor, Claude Code, Codex, Antigravity, Pi, or DeepSeek:

```text
Please install the COMSOL skill from https://github.com/2p1c/comsol-skills: shallow-clone it into a temporary directory (do not clone into my current workspace), run `node scripts/install-skill.js`, verify the installed VERSION with `node ~/.agents/skills/comsol/scripts/check-update.js`, and remove the temporary directory. If an existing copy is older, ask me before running with `--force`.
```

### Shared directory (Cursor, Codex, Pi, DeepSeek, …)

```bash
git clone https://github.com/2p1c/comsol-skills.git
cd comsol-skills
node scripts/install-skill.js
```

This always installs to `~/.agents/skills/comsol`. If Claude Code / Cursor / Codex / Pi / DeepSeek Harness is already on the machine, it also copies into that agent's native global skills folder.

To refresh existing copies from a git checkout (works on macOS, Linux, and Windows):

```bash
git pull && node scripts/install-skill.js --force
```

Or copy by hand:

```bash
cp -r skills/comsol ~/.agents/skills/comsol
```

### npm

```bash
npm install @2p1c/comsol-ai
```

The postinstall script runs the same installer. To refresh an older copy:

```bash
FORCE_INSTALL=1 npm install @2p1c/comsol-ai@latest
```

### Claude Code (`/plugin`)

```bash
/plugin marketplace add 2p1c/comsol-skills
/plugin install comsol@comsol-skills
```

Enable marketplace auto-update if you want Claude Code to notice new plugin versions. This skill still only **notifies** when a copy already exists under `~/.claude/skills/comsol`; it does not overwrite it.

### Other agents (`npx skills`)

```bash
npx skills add 2p1c/comsol-skills -g
```

## Updates

Installed copies are never overwritten automatically. Existing users are notified through multiple channels:

- **Automatic cached check**: `scripts/run-java.sh` runs `node scripts/check-update.js --cached` on stderr (at most once every 24 hours; silent when up to date or offline; set `COMSOL_SKILL_NO_UPDATE_CHECK=1` to disable).
- **Session check & fallback sources**: `node scripts/check-update.js` compares local `VERSION` against GitHub raw, falling back to jsDelivr CDN and the npm registry, and also warns if sibling copies in other agent folders are out of date.
- **GitHub Releases**: Watch [Releases](https://github.com/2p1c/comsol-skills/releases) (or subscribe to `releases.atom`) for tagged release notifications.

To update installed copies in place once notified (validates the download and rolls back on error):

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

Add `--dry-run` to preview without writing. You can also update via your original channel (`git pull && node scripts/install-skill.js --force`, `FORCE_INSTALL=1 npm install @2p1c/comsol-ai@latest`, `npx skills add 2p1c/comsol-skills -g`, or `/plugin marketplace update`).

## What's included

| Skill | Description |
|-------|-------------|
| `comsol` | Connect to a running COMSOL server, then build and inspect the model with package-free Java. Geometry comes from a model card. Verified against COMSOL 6.2. |

## Prerequisites

- COMSOL Multiphysics 6.2 or newer
- An `mphserver` already listening on this computer. The skill does not start COMSOL and does not install a Python package.

## Repository structure

```
skills/comsol/                  # The Agent Skill (self-contained)
├── VERSION                     # Single source of truth for the skill version
├── SKILL.md                    # Skill instructions
├── model-card.md               # Model-card rules and the blank card
├── examples/layer-stack.md     # One filled card
└── scripts/
    ├── lib/common.js           # Shared version, target, HTTP, and copy helpers
    ├── run-java.sh             # comsol compile + bundled JRE (+ cached update notice)
    ├── check-update.js         # Notify-only update & stale-sibling checker
    └── update-skill.js         # Explicit opt-in updater with rollback
scripts/
├── install-skill.js            # Multi-agent installer (supports --force / --check)
├── check-version-sync.js       # Version, URL, link, and shell syntax checks
└── test-install-and-update.js  # Automated install/update test suite
.claude-plugin/
├── marketplace.json            # Plugin registry manifest
└── plugin.json                 # Plugin version for Claude Code updates
docs/assets/
├── architecture.svg            # Client-server working principle diagram
└── model-card-pipeline.svg     # Model-card build pipeline diagram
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

### v2.0.1 (2026-12-03)

- Extract shared runtime helpers into `skills/comsol/scripts/lib/common.js` and deduplicate installer/updater logic
- Add multi-source update check fallback (GitHub raw → jsDelivr CDN → npm registry), 24h cached notifications in `run-java.sh`, and stale sibling-copy detection
- Add explicit opt-in updater (`skills/comsol/scripts/update-skill.js`) with staged verification and automatic rollback
- Add cross-platform `--force` / `--check` flags to `scripts/install-skill.js` and skip OS junk files during copy
- Remove unused `ultra2thin/` directory, normalize `package.json` HTTPS repo URLs, add link/syntax checks and tag-triggered GitHub Release workflow

### v2.0.0 (2026-11-24)

- Replace the mph Python skill with a client-server Java skill
- Add the model card: the agent builds only the fields written on the card
- Add `scripts/run-java.sh`, which compiles with `comsol compile` and runs on the bundled JRE
- Remove the laser-ultrasound example and the Python dependency

### v1.4.0 (2026-09-10)

- Add notify-only update check (`scripts/check-update.js`) for already-installed copies
- Install to `~/.agents/skills` plus detected Claude Code / Cursor / Codex / Pi / DeepSeek paths
- Unify version numbers and fix repo URLs (`2p1c/comsol-skills`)
- Add MIT LICENSE, plugin.json, and a version-sync CI check
- Align Chinese README, SKILL.md solve guidance, and bundled example scripts

### v1.3.0 (2026-05-12)

- 新增 `animate_results.py`：求解后自动生成波场动画 (MP4)
- 新增 3 层网格结构：光斑 0.1mm / 波区 0.5mm / 外层 2.0mm
- 修复 `exp()` 表达式 underflow 导致热源归零（需 sigma_s >= 5mm，D > 5e-5）
- 修复热膨胀耦合静默失效 → 改用 `lemm1.feature().create("tef1","ThermalExpansion")`
- 修复数据提取 NaN → 改用 `pymodel.evaluate()` + 最近邻节点查找
- 修复 `pymodel.save()` 文件锁 → UUID 文件名
- 修复 `max()`/`min()`/`if()`/空间比较在边界上评估为 0
- 新增 Client API limitations 文档表（已验证 6.2）
- debugging-log 增至 Entry 12

### v1.2.0 (2026-05-11)

- 新增 `comsolbatch` 求解模式：实时文本进度输出（替代无 GUI 的 mph solve）
- 新增 `--build-only` CLI 参数：构建后停止，方便在 COMSOL GUI 中检查
- 新增 `--config` CLI 参数：通过外部 JSON 文件覆盖默认配置
- 新增 Ctrl+C 优雅中断：求解器完成当前时间步后停止，不丢已解数据
- 新增 `study.set("plot", "on")` 和 `probesel="all"` 求解进度设置
- 修复 `SolverLog` 在客户端 API 不可用问题 → 改用 comsolbatch 日志
- 修复 `ModelUtil.showProgress(true)` 崩溃（JVM 无 Swing toolkit）
- 修复 comsolbatch 输出目录不存在问题
- 新增 Entry 8 调试记录（SolverLog 不可用 + progress window 不可用）

### v1.1.0 (2026-05-11)

- 新增双语 README（中文/English）支持语言切换
- 新增 marketplace 插件市场结构（`.claude-plugin/marketplace.json`）
- 新增版本号跨文件同步（SKILL.md / marketplace.json / README）
- 新增 CLI 项目规则文件 CLAUDE.md
- 重组目录结构：`skill/` → `skills/comsol/`，符合官方规范
- 将 Python 脚本从 `assets/` 移至 `scripts/`
- 更新 SKILL.md frontmatter（添加 `compatibility`、`metadata` 字段）

### v1.0.1 (2026-05-11)

- 修复 selection 类型标签（`Box`/`Ball` 替代 `BoxSelection`/`BallSelection`）
- 修复 `entitydim` 必须传字符串类型（`"2"` 而非 `2`）
- 修复 Box selection 的 `condition` 含义（是实体包含类型，非坐标过滤）
- 修复 Ball selection 的半径属性名为 `"r"`（非 `"radius"`）
- 修复命名选择调用方式（用 `.named()` 替代 `.set()`）
- 修复 `Free` BC 的 selection 不可编辑（默认自动管理）
- 修复 `DomainPointProbe` 不可用，改用 `CutPoint3D`
- 修复 GBK 控制台下 Unicode 字符输出报错
- 新增材料属性名发现（`density`、`youngsmodulus` 等，含短名 `rho`、`E`）

### v1.0.0 (2026-05-11)

- 首个版本：COMSOL 自动化技能（mph + Java API 混合架构）
- 激光超声仿真完整示例（热传导 → 热膨胀 → 固体力学 → Lamb 波）
- 已验证的 API 标签表（物理场、边界条件、材料属性、选择类型）
- 调试知识积累机制（`debugging-log.md` 自改进）
- 容错降级策略（stand-alone → client-server 回退）
