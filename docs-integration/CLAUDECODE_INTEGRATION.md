# ClaudeCode Integration Guide

ClaudeCodeのカスタムコマンドとして`claude docs`を追加する方法。

## インストール方法

### 1. プラグインとしてインストール

```bash
# プロジェクトをビルド
npm run build

# ClaudeCodeプラグインディレクトリにコピー
cp -r dist/ ~/.claudecode/plugins/docs-integration/
cp claudecode-plugin.json ~/.claudecode/plugins/docs-integration/

# ClaudeCodeを再起動
```

### 2. 開発者モードでインストール

```bash
# ClaudeCodeの設定ファイルに追加
echo '{
  "plugins": {
    "docs-integration": {
      "enabled": true,
      "path": "/path/to/claudecode_extension/dist"
    }
  }
}' >> ~/.claudecode/config.json
```

## 使用方法

### 基本コマンド

```bash
# ドキュメント検索
claude docs react hooks
claude docs vue composition api
claude docs typescript interfaces

# ドキュメント一覧
claude docs list
claude docs list --framework react

# ドキュメントプレビュー
claude docs preview abc12345

# インタラクティブ選択
claude docs select react state management

# おすすめドキュメント
claude docs recommend typescript
claude docs recommend --framework vue

# システム状況
claude docs status

# ヘルプ
claude docs help
claude docs help config
```

### 設定管理

```bash
# 現在の設定表示
claude docs config

# 設定変更
claude docs config set maxResults 10
claude docs config set format plain
claude docs config set previewLength 300
claude docs config set enablePreview false

# 特定の設定値取得
claude docs config get maxResults

# 設定をデフォルトに戻す
claude docs config reset

# 設定ヘルプ
claude docs config help
```

### フラグオプション

```bash
# フォーマット指定
claude docs react hooks --format json
claude docs list --format plain

# フレームワークフィルター
claude docs hooks --framework react
claude docs components --framework vue

# 結果数制限
claude docs api --limit 3

# プレビュー制御
claude docs search query --preview-length 150
claude docs search query --no-preview

# ソース表示制御
claude docs search query --no-sources
```

## プラグイン機能

### ライフサイクル

```typescript
// プラグイン有効化
await claudeDocsPlugin.onActivate();

// プラグイン無効化
await claudeDocsPlugin.onDeactivate();

// プラグインインストール
await claudeDocsPlugin.onInstall();

// プラグインアンインストール
await claudeDocsPlugin.onUninstall();
```

### 状態確認

```typescript
const status = await claudeDocsPlugin.getStatus();
console.log('Plugin Status:', status);
// {
//   active: true,
//   version: '0.1.0',
//   documentsCount: 150,
//   lastUpdate: Date,
//   configPath: '~/.claudecode/docs-config.json'
// }
```

## キーボードショートカット

- **Ctrl+Shift+D** (Windows/Linux) / **Cmd+Shift+D** (Mac): ドキュメント検索を開く

## 設定ファイル

### プラグイン設定 (`~/.claudecode/plugins.json`)

```json
{
  "docs-integration": {
    "enabled": true,
    "autoActivate": true,
    "configuration": {
      "format": "markdown",
      "maxResults": 5,
      "previewLength": 200,
      "enablePreview": true,
      "showSources": true,
      "language": "ja"
    }
  }
}
```

### ドキュメント設定 (`~/.claudecode/docs-config.json`)

```json
{
  "cacheDirectory": "~/.claudecode/cache",
  "maxCacheSize": 1000,
  "defaultLanguage": "ja",
  "searchResultLimit": 5,
  "enableSemanticSearch": false,
  "crawlTimeout": 30000,
  "maxDepth": 3,
  "respectRobotsTxt": true
}
```

## コマンド補完

ClaudeCodeは以下の補完を提供します：

```bash
claude docs [TAB]
# 候補: list, preview, select, recommend, config, status, help

claude docs config [TAB]
# 候補: show, set, get, reset, help

claude docs --[TAB]
# 候補: format, framework, limit, sources, preview
```

## トラブルシューティング

### プラグインが認識されない

```bash
# プラグインディレクトリを確認
ls ~/.claudecode/plugins/docs-integration/

# 権限を確認
chmod -R 755 ~/.claudecode/plugins/docs-integration/

# ClaudeCodeログを確認
tail -f ~/.claudecode/logs/plugins.log
```

### データベース初期化エラー

```bash
# データベースファイルを削除して再初期化
rm ~/.claudecode/docs-database.db
claude docs status  # 自動的に再初期化される
```

### 設定エラー

```bash
# 設定をデフォルトに戻す
claude docs config reset

# または設定ファイルを削除
rm ~/.claudecode/docs-config.json
```

## 開発者向け情報

### カスタムコマンド拡張

```typescript
import { getClaudeDocsCommand } from 'claudecode-docs-integration';

const command = getClaudeDocsCommand();

// カスタムコマンドの実行
const result = await command.execute({
  args: ['react', 'hooks'],
  flags: { format: 'json', limit: '10' },
  options: {}
});

console.log(result.output);
```

### プラグインAPI

```typescript
import { createClaudeCodeDocsPlugin } from 'claudecode-docs-integration';

const plugin = createClaudeCodeDocsPlugin();

// プラグインをClaudeCodeに登録
claudecode.registerPlugin(plugin);
```

## サポート

- **GitHub Issues**: 問題報告やフィーチャーリクエスト
- **Documentation**: 詳細な使用方法とAPI
- **Community**: ユーザーコミュニティでの質問と回答