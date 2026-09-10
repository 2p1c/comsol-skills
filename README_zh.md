# COMSOL AI

[English](README.md) | [中文](README_zh.md)

COMSOL Multiphysics 自动化技能——通过 Python 程序化建模与仿真。

适用于 Cursor、Claude Code、Codex、Pi、DeepSeek Harness，以及任何读取 Agent Skills（`SKILL.md`）的客户端。

> **版本**: 1.4.0

## 安装

任选一种即可。它们都会把 `skills/comsol` 拷到各 Agent 的 skill 目录；**已有副本不会被覆盖**，除非设置 `FORCE_INSTALL=1`。

### 通用目录（Cursor、Codex、Pi、DeepSeek 等）

```bash
git clone https://github.com/2p1c/comsol-skills.git
cd comsol-skills
node scripts/install-skill.js
```

会安装到 `~/.agents/skills/comsol`。若本机已有 Claude Code / Cursor / Codex / Pi / DeepSeek Harness，还会拷到对应的原生全局 skill 目录。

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

已安装的副本不会被自动覆盖。Agent 在本会话第一次做 COMSOL 相关任务时，会在技能目录下运行 `node scripts/check-update.js`，对比本地 `VERSION` 与 GitHub；若有新版本，会打印升级命令。`npm install` 也会做同样的检查。

## 包含内容

| 技能 | 说明 |
|-------|-------------|
| `comsol` | COMSOL 建模、物理场设置、网格划分、参数化/时域研究、结果提取。基于 mph + COMSOL Java API，已通过 COMSOL 6.2 实机验证。 |

## 环境要求

- COMSOL Multiphysics 6.0–6.3
- Python 3.x + `mph`、`numpy`、`pandas`

## 仓库结构

```
skills/comsol/          # 技能目录
├── VERSION             # 版本号唯一来源
├── SKILL.md            # 技能说明
├── scripts/            # 仿真脚本（含 check-update.js）
├── references/         # API 参考、调试日志、示例
examples/               # 可运行的激光超声示例
ultra2thin/             # 实验性 2D 台阶板示例
.claude-plugin/
├── marketplace.json    # 插件市场清单
└── plugin.json         # Claude Code 插件版本
```

## 更新日志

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
