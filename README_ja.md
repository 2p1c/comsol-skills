# COMSOL AI

[English](README.md) | [中文](README_zh.md) | [Español](README_es.md) | [日本語](README_ja.md)

COMSOL Multiphysics 向け Agent Skill。追加パッケージなしの Java で `mphserver` に接続し（未起動なら自動起動）、ジオメトリはモデルカードから構築します。

Cursor、Claude Code、Codex、Antigravity、Pi、DeepSeek Harness、および `SKILL.md` を読む任意のクライアントで使えます。

> **バージョン**: 2.1.0

## 仕組み

![COMSOL AI のクライアント・サーバ構成](docs/assets/architecture.svg)

![モデルカードによる構築フロー](docs/assets/model-card-pipeline.svg?v=2)

## インストール

### Agent に貼り付ける（推奨）

```text
https://github.com/2p1c/comsol-skills の COMSOL スキルをインストールしてください。一時ディレクトリへ shallow clone し（現在のワークスペースには clone しない）、`node scripts/install-skill.js` を実行し、`node ~/.agents/skills/comsol/scripts/check-update.js` でインストール済み VERSION を確認してから一時ディレクトリを削除してください。既存のコピーが古い場合は、`--force` を付ける前に確認してください。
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

インストール済みのコピーは自動では上書きされません。新しいバージョンがあるとスキルが通知します。インストール済みの全コピーをその場で更新するには:

```bash
node ~/.agents/skills/comsol/scripts/update-skill.js --all
```

## 前提条件

- COMSOL Multiphysics 6.2 以降（Python パッケージは不要）
- `mphserver`：未待ち受けのときは `scripts/ensure-server.sh` / `scripts/run-java.sh` が自動起動して監視します（初回は COMSOL サーバのログインを一度保存する必要があります）

## リポジトリ構成

```
skills/comsol/                  # 自己完結の Agent Skill
├── VERSION                     # バージョンの唯一の出典
├── SKILL.md                    # スキルの手順
├── model-card.md               # モデルカードの規則と空のひな形
├── examples/layer-stack.md     # 記入済みカードの例
└── scripts/
    ├── ensure-server.sh        # mphserver の起動・監視・停止
    ├── run-java.sh             # comsol compile と同梱 JRE
    ├── check-update.js         # 通知のみの更新確認
    ├── update-skill.js         # 明示的な一括更新
    └── lib/common.js           # 共通ヘルパー
.claude-plugin/                 # Claude Code プラグインのマニフェスト
scripts/                        # インストーラ、バージョン/リンク確認、テスト
docs/assets/                    # 構成図とパイプライン図
```

## Star 履歴

<a href="https://www.star-history.com/#2p1c/comsol-skills&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
    <img alt="Star History チャート" src="https://api.star-history.com/svg?repos=2p1c/comsol-skills&type=Date" />
  </picture>
</a>

## 変更履歴

### v2.1.0 (2026-12-04)

- `skills/comsol/scripts/ensure-server.sh`（`start|status|stop`）を追加し、未待ち受けの `mphserver` を自動起動・監視
- `run-java.sh` は既定で `mphserver` を自動起動（無効にするには `COMSOL_AUTO_START_SERVER=0`）
- README を簡素化し、Agent に貼り付けられるインストール文を追加

### v2.0.1 (2026-12-03)

- 複数ソースの更新確認、24 時間キャッシュの通知、古いコピーの検出、任意の `update-skill.js` を追加
- 未使用の `ultra2thin/` を削除し、リポジトリ URL を統一。構成図と Star 履歴を追加

### v2.0.0 (2026-11-24)

- mph の Python スキルを、モデルカード駆動のパッケージ不要 Java クライアント・サーバスキルに置き換え

<details>
<summary>以前のバージョン（v1.0.0 – v1.4.0）</summary>

- **v1.4.0 (2026-09-10)**：通知のみの更新確認、複数 Agent へのインストール、バージョン同期 CI
- **v1.3.0 (2026-05-12)**：波場アニメーション、3 層メッシュ、クライアント API の修正
- **v1.2.0 (2026-05-11)**：`comsolbatch` 求解モード、`--build-only` / `--config`
- **v1.1.0 (2026-05-11)**：二言語 README、Claude Code マーケットプレイス構成
- **v1.0.1 (2026-05-11)**：選択、プローブ、材料プロパティの修正
- **v1.0.0 (2026-05-11)**：初回リリース

</details>
