# ClaudeCode ドキュメント統合システム

ClaudeCode向けの強力なドキュメント統合システムで、Cursorの@Docs機能と同様の機能に加え、技術ドキュメントへのアクセスと管理のための拡張機能を提供します。

## 🚀 ClaudeCode カスタムコマンド

このシステムは `claude docs` カスタムコマンドとしてClaudeCodeに統合できます。

## 機能

- 📚 **事前構築ドキュメント**: 人気フレームワークドキュメント（React、Vue、Angular、Node.jsなど）への即座のアクセス
- 🔍 **インテリジェント検索**: セマンティック理解とコンテキスト対応結果による全文検索
- 🌐 **カスタムドキュメント**: 自動クローリングとインデックス化による任意のドキュメントサイトの追加
- 💾 **オフラインサポート**: ドキュメントへのオフラインアクセス用ローカルキャッシュ
- 🎯 **フレームワーク検出**: 自動フレームワーク検出と分類
- 🔧 **CLIインターフェース**: すべての操作に対応する包括的なコマンドラインインターフェース
- 🚀 **高性能**: 最適化された検索インデックス付きSQLiteベースストレージ

## インストール

### ClaudeCodeプラグインとしてインストール（推奨）

```bash
# リポジトリをクローン
git clone <このリポジトリ>
cd claudecode_extension/docs-integration

# プラグインインストールスクリプトを実行
./scripts/install-plugin.sh
```

### npm パッケージとしてインストール

```bash
npm install -g claudecode-docs-integration
```

## ClaudeCode統合使用法

### 基本的な使用方法

```bash
# ドキュメント検索
claude docs react hooks
claude docs vue composition api

# ドキュメントソースの追加
claude docs add vue-docs https://vuejs.org
claude docs add my-framework https://docs.myframework.com

# ドキュメント一覧
claude docs list
claude docs list --framework react

# インタラクティブ選択
claude docs select typescript interfaces

# おすすめドキュメント
claude docs recommend angular

# 設定管理
claude docs config
claude docs config set maxResults 10

# ヘルプ
claude docs help
```

### フラグオプション

```bash
# 出力フォーマット指定
claude docs react hooks --format json
claude docs list --format plain

# フレームワークフィルター
claude docs components --framework vue

# 結果数制限
claude docs api --limit 5

# プレビュー制御
claude docs search --preview-length 200
claude docs search --no-preview
```

## 従来のCLI使用法

1. **システムの初期化**:
   ```bash
   claudecode-docs init
   ```

2. **ドキュメント検索**:
   ```bash
   claudecode-docs search "react hooks"
   ```

3. **カスタムドキュメントの追加**:
   ```bash
   claudecode-docs docs add https://docs.myframework.com
   ```

4. **利用可能なドキュメントの一覧表示**:
   ```bash
   claudecode-docs docs list
   ```

## コマンド

### 検索コマンド

```bash
# 全ドキュメントを検索
claudecode-docs search "クエリ"

# フィルター付き検索
claudecode-docs search "クエリ" --framework react --limit 5
```

### ドキュメント管理

```bash
# 新しいドキュメントソースを追加
claudecode-docs docs add <url> [オプション]

# 全ドキュメントソースの一覧表示
claudecode-docs docs list [--framework <名前>] [--type prebuilt|custom]

# ドキュメントソースの削除
claudecode-docs docs remove <id>

# ドキュメントソースの更新
claudecode-docs docs refresh <id>

# 事前構築ドキュメントのインストール
claudecode-docs docs install [フレームワーク...] [--all]
```

### 設定

```bash
# 現在の設定を表示
claudecode-docs config show

# 設定値の設定
claudecode-docs config set <キー> <値>

# 設定をデフォルトにリセット
claudecode-docs config reset
```

### システム情報

```bash
# システムステータスと統計情報を表示
claudecode-docs status
```

## サポートされているフレームワーク

### 利用可能な事前構築ドキュメント

- **フロントエンドフレームワーク**: React、Vue.js、Angular、Svelte
- **メタフレームワーク**: Next.js、Nuxt.js
- **バックエンド**: Node.js、Express.js、Fastify
- **ビルドツール**: Vite、Webpack
- **テスト**: Jest、Vitest
- **データベース**: Prisma、MongoDB
- **スタイリング**: Tailwind CSS
- **言語**: TypeScript

## 設定

設定は `~/.claudecode/docs-config.json` に保存されます。主要な設定項目は以下の通りです：

```json
{
  "cacheDirectory": "~/.claudecode/cache",
  "maxCacheSize": 1000,
  "defaultLanguage": "ja",
  "searchResultLimit": 20,
  "enableSemanticSearch": false,
  "crawlTimeout": 30000,
  "maxDepth": 3,
  "respectRobotsTxt": true,
  "claudeApiKey": null,
  "enableAIEnhancement": false
}
```

### AI機能の拡張

AI機能（セマンティック検索、インテリジェント提案）を有効にするには：

```bash
claudecode-docs config set claudeApiKey "your-api-key"
```

## API使用法

ライブラリをプログラムで使用することも可能です：

```typescript
import { DocumentService, getDatabaseManager } from 'claudecode-docs-integration';

// 初期化
const dbManager = getDatabaseManager();
await dbManager.initialize();

// サービスの作成
const documentService = new DocumentService();

// ドキュメントの追加
await documentService.addDocument({
  url: 'https://docs.example.com',
  options: {
    maxDepth: 3,
    extractCodeBlocks: true
  }
});

// 検索
const results = await documentService.searchDocuments({
  query: '認証',
  framework: 'react',
  limit: 10
});
```

## 開発

### セットアップ

```bash
git clone <リポジトリ>
cd claudecode_extension/docs-integration
npm install
```

### ビルド

```bash
npm run build
```

### テスト

```bash
npm test
```

### 開発モード

```bash
npm run dev
```

## アーキテクチャ

システムはモジュラーアーキテクチャで構築されています：

- **CLI層**: インタラクティブプロンプト付きコマンドラインインターフェース
- **サービス層**: ドキュメント管理と検索のビジネスロジック
- **データ層**: FTS5検索インデックス付きSQLiteデータベース
- **クローラー層**: Webクローリングとコンテンツ抽出
- **設定層**: 設定管理と検証

## 貢献

1. リポジトリをフォーク
2. 機能ブランチを作成
3. 変更を実装
4. 新機能のテストを追加
5. すべてのテストが通ることを確認
6. プルリクエストを提出

## ライセンス

MIT License - 詳細はLICENSEファイルを参照してください。

## ロードマップ

- [x] **ClaudeCodeカスタムコマンド統合** - `claude docs` コマンド
- [x] **@docs チャット統合** - チャット内での@docs機能
- [x] **高度なプレビューシステム** - インタラクティブなドキュメント選択
- [x] **設定管理システム** - 包括的な設定とヘルプ
- [ ] セマンティック検索用ベクトル埋め込み
- [ ] チーム協力機能
- [ ] ブラウザ拡張機能の統合
- [ ] AI駆動ドキュメント生成
- [ ] 多言語サポート
- [ ] 人気IDEとの統合
- [ ] リアルタイムドキュメント更新
- [ ] カスタムドキュメントテンプレート

## サポート

問題や機能要望については、GitHubイシュートラッカーをご利用ください。

## 🆕 New @docs Format

### @docs:function/args フォーマット

新しい構造化フォーマットを追加しました：

```bash
# 新しいフォーマット
@docs:search/react hooks          # 検索
@docs:read/react                  # ドキュメント全体を読み込み
@docs:add/vue-docs https://vuejs.org  # ドキュメント追加
@docs:list/vue                    # フレームワーク別リスト
@docs:config/set maxResults 10    # 設定変更

# 従来のフォーマットも引き続きサポート
@docs react hooks                 # 検索
@docs add vue-docs https://vuejs.org  # ドキュメント追加
```

### 新しいコマンド

- **@docs:read/{name}** - 指定したドキュメント全体を読み込み
  - フレームワーク名、ドキュメント名、またはIDで指定可能
  - `@docs:read/react` - Reactドキュメント全体
  - `@docs:read/vue-docs` - カスタム追加したVueドキュメント

## 📁 ファイル構成

### コア機能
- `src/chat/` - @docs チャット統合機能
- `src/cli/` - コマンドライン インターフェース
- `src/services/` - ドキュメント管理・検索サービス
- `src/models/` - データベースモデル

### ClaudeCode統合
- `src/claudecode-integration/` - ClaudeCodeプラグイン統合
- `claudecode-plugin.json` - プラグイン設定
- `scripts/install-plugin.sh` - インストールスクリプト
- `CLAUDECODE_INTEGRATION.md` - 統合ガイド

### 使用例
- `usage-example.ts` - 基本的な使用例
- `preview-example.ts` - プレビュー機能の使用例
- `config-example.ts` - 設定管理の使用例
- `claudecode-example.ts` - ClaudeCode統合の使用例

## 🔧 開発者向け情報

### TypeScript API

```typescript
import { 
  getChatDocsIntegration,
  processDocsMessage,
  getClaudeDocsCommand
} from 'claudecode-docs-integration';

// チャット統合
const integration = getChatDocsIntegration();
const response = await processDocsMessage('@docs react hooks');

// ClaudeCodeコマンド
const command = getClaudeDocsCommand();
const result = await command.execute({
  args: ['react', 'hooks'],
  flags: { format: 'json' },
  options: {}
});
```

### プラグイン開発

```typescript
import { createClaudeCodeDocsPlugin } from 'claudecode-docs-integration';

const plugin = createClaudeCodeDocsPlugin();
claudecode.registerPlugin(plugin);
```