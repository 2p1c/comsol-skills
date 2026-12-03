# COMSOL AI

[English](README.md) | [中文](README_zh.md)

COMSOL Multiphysics 自动化技能——用无依赖的 Java 连接已经启动的服务。几何按模型卡片来建。

适用于 Cursor、Claude Code、Codex、Pi、DeepSeek Harness，以及任何读取 Agent Skills（`SKILL.md`）的客户端。

> **版本**: 2.0.1

## 工作原理

### 客户端-服务端执行架构

![COMSOL AI 客户端-服务端工作原理](docs/assets/architecture.svg)

### 模型卡片驱动建模流程

![模型卡片驱动建模流程](docs/assets/model-card-pipeline.svg)

## 安装

任选一种即可。它们都会把 `skills/comsol` 拷到各 Agent 的 skill 目录；**已有副本不会被覆盖**，除非传入 `--force` 或设置 `FORCE_INSTALL=1`。

### 最简单：直接复制发给你的 Agent（推荐）

直接把下面这段话发给 Cursor、Claude Code、Codex、Antigravity、Pi 或 DeepSeek：

```text
请帮我安装 https://github.com/2p1c/comsol-skills 里的 COMSOL 技能：浅克隆到一个临时目录（不要克隆到当前工作区），运行 `node scripts/install-skill.js`，再用 `node ~/.agents/skills/comsol/scripts/check-update.js` 验证安装版本，最后清理临时目录。如果本机已有旧版本副本，先告知我再决定是否加 `--force` 覆盖。
```

### 通用目录（Cursor、Codex、Pi、DeepSeek 等）

```bash
git clone https://github.com/2p1c/comsol-skills.git
cd comsol-skills
node scripts/install-skill.js
```

会安装到 `~/.agents/skills/comsol`。若本机已有 Claude Code / Cursor / Codex / Pi / DeepSeek Harness，还会拷到对应的原生全局 skill 目录。

从 git 仓库刷新已有副本（跨 macOS / Linux / Windows 通用）：

```bash
git pull && node scripts/install-skill.js --force
```

或手动复制：

```bash
cp -r skills/comsol ~/.agents/skills/comsol
```

### npm

```bash
npm install @2p1c/comsol-ai
```

`postinstall` 会跑同一套安装逻辑。刷新旧副本：

```bash
FORCE_INSTALL=1 npm install @2p1c/comsol-ai@latest
```

### Claude Code（`/plugin`）

```bash
/plugin marketplace add 2p1c/comsol-skills
/plugin install comsol@comsol-skills
```

需要的话可打开 marketplace 自动更新，以便发现新的 plugin 版本。已存在的 `~/.claude/skills/comsol` 仍只提示、不覆盖。

### 其他 Agent（`npx skills`）

```bash
npx skills add 2p1c/comsol-skills -g
```

## 更新

已安装的副本不会被自动覆盖。已经加载过该技能的用户可通过多种方式及时收到更新提醒：

- **自动缓存提醒**：运行 `scripts/run-java.sh` 时会自动在 `stderr` 执行带 24 小时缓存的 `node scripts/check-update.js --cached`（最新版或离线时静默；可通过 `COMSOL_SKILL_NO_UPDATE_CHECK=1` 关闭）。
- **多源检查与多副本同步提醒**：`node scripts/check-update.js` 依次检查 GitHub Raw → jsDelivr CDN → npm registry，避免单一源超时漏报，同时扫描本机其他 Agent 目录中版本落后的旧副本并提示。
- **GitHub Releases 订阅**：在仓库开启 Watch [Releases](https://github.com/2p1c/comsol-skills/releases)（或订阅 `releases.atom`），发版即可收到通知。

收到更新提示后，可直接一键就地更新所有已安装副本（先在临时目录校验完整性，失败自动回滚）：

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

加 `--dry-run` 可先预览变更而不写入。也可以按原安装方式更新（`git pull && node scripts/install-skill.js --force`、`FORCE_INSTALL=1 npm install @2p1c/comsol-ai@latest`、`npx skills add 2p1c/comsol-skills -g` 或 `/plugin marketplace update`）。

## 包含内容

| 技能 | 说明 |
|-------|-------------|
| `comsol` | 连接已经启动的 COMSOL 服务，用无依赖的 Java 建模和查看。几何来自模型卡片。已在 COMSOL 6.2 上验证。 |

## 环境要求

- COMSOL Multiphysics 6.2 或更新版本
- 本机已经在监听的 `mphserver`。这个技能不负责启动 COMSOL，也不安装 Python 包。

## 仓库结构

```
skills/comsol/                  # 技能目录（自包含，无外部依赖）
├── VERSION                     # 版本号唯一来源
├── SKILL.md                    # 技能说明
├── model-card.md               # 模型卡片的规则和空白格式
├── examples/layer-stack.md     # 填好的一份卡片
└── scripts/
    ├── lib/common.js           # 公共版本号、目录探测、HTTP 与复制工具
    ├── run-java.sh             # comsol compile + 自带 JRE（附带缓存更新提醒）
    ├── check-update.js         # 仅提示的更新检查与陈旧副本检测
    └── update-skill.js         # 显式触发的一键更新脚本（带回滚）
scripts/
├── install-skill.js            # 多 Agent 安装脚本（支持 --force / --check）
├── check-version-sync.js       # 版本同步、仓库链接与脚本语法检查
└── test-install-and-update.js  # 安装与更新自动化测试
.claude-plugin/
├── marketplace.json            # 插件市场清单
└── plugin.json                 # Claude Code 插件版本
docs/assets/
├── architecture.svg            # 客户端-服务端工作原理示意图
└── model-card-pipeline.svg     # 模型卡片驱动建模流程示意图
```

## Star 趋势

<a href="https://www.star-history.com/#2p1c/comsol-skills&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
  </picture>
</a>

## 更新日志

### v2.0.1 (2026-12-03)

- 抽取技能运行时公共模块 `skills/comsol/scripts/lib/common.js`，消除安装与更新脚本间的重复代码
- 增强更新通知：支持 GitHub Raw → jsDelivr CDN → npm 多源回退、`run-java.sh` 24 小时缓存静默提醒，以及多 Agent 目录陈旧副本检测
- 新增显式一键更新脚本 `skills/comsol/scripts/update-skill.js`，支持 `--all` / `--dry-run` 与失败自动回滚
- 为 `scripts/install-skill.js` 增加跨平台 `--force` / `--check` 参数，复制时自动忽略 `.DS_Store` / `Thumbs.db`
- 清理无用的 `ultra2thin/` 目录，规范 `package.json` 的 HTTPS 仓库链接，补充文档链接校验与 tag 自动发布 Release 工作流

### v2.0.0 (2026-11-24)

- 用客户端-服务端的 Java 技能替换原来的 mph Python 技能
- 增加模型卡片：Agent 只建卡片上写了的内容
- 增加 `scripts/run-java.sh`，用 `comsol compile` 编译，用自带的 JRE 运行
- 去掉激光超声示例和 Python 依赖

### v1.4.0 (2026-09-10)

- 新增仅提示、不覆盖的更新检查（`scripts/check-update.js`）
- 安装到 `~/.agents/skills`，并在检测到 Claude Code / Cursor / Codex / Pi / DeepSeek 时写入其原生目录
- 统一版本号，仓库地址改为 `2p1c/comsol-skills`
- 补充 MIT LICENSE、plugin.json，以及版本一致性 CI
- 对齐中文 README、SKILL.md 求解说明，以及捆绑的示例脚本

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
