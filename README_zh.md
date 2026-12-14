# COMSOL AI

[English](README.md) | [中文](README_zh.md) | [Español](README_es.md) | [日本語](README_ja.md)

COMSOL Multiphysics 自动化技能——用无依赖 Java 连接 `mphserver`（未启动时自动拉起并监听），几何按模型卡片生成。

适用于 Cursor、Claude Code、Codex、Antigravity、Pi、DeepSeek Harness 及所有支持 `SKILL.md` 的 Agent 客户端。

> **版本**: 2.1.0

## 工作原理

![COMSOL AI 客户端-服务端工作原理](docs/assets/architecture.svg)

![模型卡片驱动建模流程](docs/assets/model-card-pipeline.svg?v=2)

## 安装

### 直接复制发给你的 Agent（推荐）

```text
请帮我安装 https://github.com/2p1c/comsol-skills 里的 COMSOL 技能：浅克隆到一个临时目录（不要克隆到当前工作区），运行 `node scripts/install-skill.js`，再用 `node ~/.agents/skills/comsol/scripts/check-update.js` 验证安装版本，最后清理临时目录。如果本机已有旧版本副本，先告知我再决定是否加 `--force` 覆盖。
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

### Claude Code（`/plugin`）

```bash
/plugin marketplace add 2p1c/comsol-skills
/plugin install comsol@comsol-skills
```

### Codex（`$skill-installer`）

```text
$skill-installer install https://github.com/2p1c/comsol-skills/tree/master/skills/comsol
```

### `npx skills`

```bash
npx skills add 2p1c/comsol-skills -g
```

## 更新

已安装的副本不会被自动覆盖，有新版本时会给出提醒。一键更新全部已安装副本：

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

## 环境要求

- COMSOL Multiphysics 6.2 及以上（无需安装 Python 包）
- `mphserver`：未监听时由 `scripts/ensure-server.sh` / `scripts/run-java.sh` 自动启动并等待端口就绪（首次使用需交互启动一次保存 COMSOL 登录凭据）

## 仓库结构

```
skills/comsol/                  # 自包含技能目录
├── VERSION                     # 版本号唯一来源
├── SKILL.md                    # 技能说明
├── model-card.md               # 模型卡片规范与空白模板
├── examples/layer-stack.md     # 填好的卡片示例
└── scripts/
    ├── ensure-server.sh        # 启动、监听与停止 mphserver
    ├── run-java.sh             # comsol compile + 自带 JRE
    ├── check-update.js         # 仅提示的更新检查
    ├── update-skill.js         # 显式一键更新脚本
    └── lib/common.js           # 公共工具
.claude-plugin/                 # Claude Code 插件清单
scripts/                        # 安装脚本、版本/链接检查与测试
docs/assets/                    # 工作原理示意图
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

### v2.1.0 (2026-12-04)

- 新增 `skills/comsol/scripts/ensure-server.sh`（`start|status|stop`），支持自动启动并监听 `mphserver`
- `run-java.sh` 默认在连接前自动拉起本地未监听的 `mphserver`（可设 `COMSOL_AUTO_START_SERVER=0` 关闭）
- 精简中英文 README，新增一键复制给 Agent 的安装提示词

### v2.0.1 (2026-12-03)

- 增强多源更新检查、24 小时缓存提醒、多目录旧副本检测与一键更新脚本 `update-skill.js`
- 清理 `ultra2thin/`、规范仓库链接，新增工作原理示意图与 Star 趋势图

### v2.0.0 (2026-11-24)

- 用无依赖 Java 客户端-服务端架构 + 模型卡片替换原有的 mph Python 技能

<details>
<summary>历史版本（v1.0.0 – v1.4.0）</summary>

- **v1.4.0 (2026-09-10)**：仅提示更新检查、多 Agent 目录安装、版本一致性 CI
- **v1.3.0 (2026-05-12)**：波场动画、3 层网格结构与客户端 API 修复
- **v1.2.0 (2026-05-11)**：`comsolbatch` 求解模式、`--build-only` / `--config` 参数
- **v1.1.0 (2026-05-11)**：双语 README、Claude Code 插件市场清单
- **v1.0.1 (2026-05-11)**：选择集、探针与材料属性名修复
- **v1.0.0 (2026-05-11)**：首个版本发布

</details>
