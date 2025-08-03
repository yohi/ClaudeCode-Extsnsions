# 設計書

## 概要

ClaudeCode拡張フレームワーク向けドキュメント統合システムは、Cursor の @Docs 機能に類似した機能を提供するモジュラー型アーキテクチャです。このシステムは、公式ドキュメントの統合、カスタムドキュメントの追加、チーム共有、インテリジェントな検索、オフライン機能、ドキュメント生成機能を提供します。

## アーキテクチャ

### 全体アーキテクチャ

```mermaid
graph TB
    subgraph "CLI インターフェース層"
        CLI[ClaudeCode CLI]
        DocsCmd[@docs コマンド]
        ConfigCmd[設定コマンド]
        ManageCmd[管理コマンド]
    end
    
    subgraph "コア処理層"
        DocProcessor[ドキュメント処理エンジン]
        SearchEngine[検索エンジン]
        CacheManager[キャッシュマネージャー]
        ConfigManager[設定管理]
        AIIntegration[AI統合サービス]
    end
    
    subgraph "データ層"
        LocalDB[(ローカルDB - SQLite)]
        SearchIndex[(検索インデックス - JSON)]
        FileCache[(ファイルキャッシュ)]
        ConfigFiles[(設定ファイル)]
    end
    
    subgraph "外部サービス"
        WebCrawler[Webクローラー]
        PrebuiltDocs[事前構築ドキュメント]
        ClaudeAPI[Claude API]
    end
    
    CLI --> DocsCmd
    CLI --> ConfigCmd
    CLI --> ManageCmd
    
    DocsCmd --> DocProcessor
    DocsCmd --> SearchEngine
    ConfigCmd --> ConfigManager
    ManageCmd --> DocProcessor
    
    DocProcessor --> WebCrawler
    DocProcessor --> PrebuiltDocs
    DocProcessor --> LocalDB
    
    SearchEngine --> SearchIndex
    SearchEngine --> AIIntegration
    
    CacheManager --> FileCache
    ConfigManager --> ConfigFiles
    
    AIIntegration --> ClaudeAPI
```

### CLIベース構成

#### 1. ドキュメント処理エンジン
- **責任**: ドキュメントの追加、更新、削除、メタデータ管理
- **技術**: Node.js/TypeScript
- **データベース**: SQLite (軽量、ローカル)

#### 2. 検索エンジン
- **責任**: 全文検索、セマンティック検索、結果ランキング
- **技術**: ローカル検索インデックス (JSON/SQLite FTS)
- **AI統合**: Claude API

#### 3. Webクローラー
- **責任**: Webサイトのクローリング、コンテンツ抽出、構造化
- **技術**: Puppeteer, Cheerio
- **処理**: 同期処理（CLIの性質上）

#### 4. キャッシュマネージャー
- **責任**: オフライン機能、パフォーマンス最適化
- **技術**: ファイルシステムベースキャッシュ
- **戦略**: LRU, 使用頻度ベース

#### 5. 設定管理
- **責任**: ユーザー設定、ドキュメント設定、チーム設定
- **技術**: JSON/YAML設定ファイル
- **場所**: ~/.claudecode/ ディレクトリ

## コンポーネントと インターフェース

### 1. CLIコマンドインターフェース

#### DocsCommand
```typescript
interface DocsCommand {
  // @docs コマンド処理
  handleDocsQuery(query: string): Promise<DocsResponse>
  
  // ドキュメント一覧表示
  listAvailableDocs(): Promise<DocumentSummary[]>
  
  // 検索結果表示
  displaySearchResults(results: SearchResult[]): void
  
  // インタラクティブ選択
  promptDocumentSelection(options: DocumentOption[]): Promise<string>
}
```

#### ManagementCommands
```typescript
interface ManagementCommands {
  // カスタムドキュメント追加
  addDocument(url: string, options?: CrawlOptions): Promise<void>
  
  // ドキュメント一覧表示
  listDocuments(filter?: DocumentFilter): void
  
  // ドキュメント削除
  removeDocument(documentId: string): Promise<void>
  
  // ドキュメント更新
  updateDocument(documentId: string): Promise<void>
  
  // 設定管理
  configureSettings(settings: DocsSettings): Promise<void>
}
```

### 2. バックエンドサービス

#### DocumentService
```typescript
interface DocumentService {
  // ドキュメント追加
  addDocument(source: DocumentSource): Promise<Document>
  
  // ドキュメント検索
  searchDocuments(query: SearchQuery): Promise<SearchResult[]>
  
  // ドキュメント取得
  getDocument(documentId: string): Promise<Document>
  
  // ドキュメント更新
  updateDocument(documentId: string, updates: DocumentUpdate): Promise<Document>
  
  // ドキュメント削除
  deleteDocument(documentId: string): Promise<void>
}
```

#### CrawlerService
```typescript
interface CrawlerService {
  // サイトクローリング
  crawlSite(url: string, options: CrawlOptions): Promise<CrawlResult>
  
  // コンテンツ抽出
  extractContent(html: string): Promise<ExtractedContent>
  
  // 構造化データ生成
  structureContent(content: ExtractedContent): Promise<StructuredDocument>
  
  // クローリング状況監視
  getCrawlStatus(crawlId: string): Promise<CrawlStatus>
}
```

#### SearchService
```typescript
interface SearchService {
  // インデックス作成
  indexDocument(document: StructuredDocument): Promise<void>
  
  // 検索実行
  search(query: SearchQuery, context?: SearchContext): Promise<SearchResult[]>
  
  // セマンティック検索
  semanticSearch(query: string, embeddings: number[]): Promise<SearchResult[]>
  
  // クロスドキュメント検索
  crossDocumentSearch(query: string, documentIds: string[]): Promise<SearchResult[]>
}
```

## データモデル

### Document
```typescript
interface Document {
  id: string
  title: string
  url: string
  type: 'prebuilt' | 'custom'
  framework: string
  version?: string
  description: string
  crawlDate: Date
  lastUpdated: Date
  teamShared: boolean
  teamId?: string
  metadata: DocumentMetadata
  content: DocumentContent[]
  status: 'active' | 'updating' | 'error'
}

interface DocumentMetadata {
  language: string
  tags: string[]
  category: string
  officialSource: boolean
  crawlDepth: number
  pageCount: number
  size: number
}

interface DocumentContent {
  id: string
  path: string
  title: string
  content: string
  htmlContent: string
  headings: Heading[]
  codeBlocks: CodeBlock[]
  links: Link[]
  embeddings: number[]
}
```

### SearchResult
```typescript
interface SearchResult {
  documentId: string
  documentTitle: string
  contentId: string
  title: string
  snippet: string
  relevanceScore: number
  source: string
  url: string
  context: SearchContext
  highlights: TextHighlight[]
}

interface SearchContext {
  framework: string
  category: string
  relatedTopics: string[]
  codeExamples: CodeExample[]
}
```

### DocsSettings
```typescript
interface DocsSettings {
  // ローカル設定
  cacheDirectory: string
  maxCacheSize: number
  defaultLanguage: string
  
  // 検索設定
  searchResultLimit: number
  enableSemanticSearch: boolean
  
  // クローリング設定
  crawlTimeout: number
  maxDepth: number
  respectRobotsTxt: boolean
  
  // AI統合設定
  claudeApiKey?: string
  enableAIEnhancement: boolean
  
  // チーム設定（オプション）
  teamId?: string
  sharedDocsPath?: string
}

interface CrawlOptions {
  maxDepth: number
  includePatterns: string[]
  excludePatterns: string[]
  followExternalLinks: boolean
  extractCodeBlocks: boolean
  respectRobotsTxt: boolean
}
```

## エラーハンドリング

### エラー分類と対応

#### 1. クローリングエラー
```typescript
enum CrawlErrorType {
  NETWORK_ERROR = 'network_error',
  PERMISSION_DENIED = 'permission_denied',
  INVALID_URL = 'invalid_url',
  CONTENT_TOO_LARGE = 'content_too_large',
  RATE_LIMITED = 'rate_limited'
}

interface CrawlError {
  type: CrawlErrorType
  message: string
  url: string
  retryable: boolean
  suggestedAction: string
}
```

#### 2. 検索エラー
```typescript
enum SearchErrorType {
  INDEX_UNAVAILABLE = 'index_unavailable',
  QUERY_TOO_COMPLEX = 'query_too_complex',
  NO_RESULTS = 'no_results',
  SERVICE_TIMEOUT = 'service_timeout'
}

interface SearchError {
  type: SearchErrorType
  message: string
  query: string
  suggestions: string[]
}
```

#### 3. 認証・権限エラー
```typescript
enum AuthErrorType {
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  TOKEN_EXPIRED = 'token_expired',
  TEAM_ACCESS_DENIED = 'team_access_denied'
}
```

### エラー処理戦略

#### リトライ機能
```typescript
interface RetryConfig {
  maxRetries: number
  backoffStrategy: 'exponential' | 'linear' | 'fixed'
  baseDelay: number
  maxDelay: number
  retryableErrors: string[]
}
```

#### フォールバック機能
```typescript
interface FallbackStrategy {
  // キャッシュからの代替結果
  useCachedResults: boolean
  
  // 類似ドキュメントの提案
  suggestAlternatives: boolean
  
  // 部分的な結果の表示
  showPartialResults: boolean
  
  // オフラインモードへの切り替え
  switchToOfflineMode: boolean
}
```

## テスト戦略

### 1. ユニットテスト
- **対象**: 各サービスの個別機能
- **フレームワーク**: Jest, Mocha
- **カバレッジ**: 90%以上

### 2. 統合テスト
- **対象**: サービス間の連携
- **ツール**: Supertest, TestContainers
- **シナリオ**: エンドツーエンドワークフロー

### 3. パフォーマンステスト
- **対象**: 検索速度、クローリング性能
- **ツール**: Artillery, k6
- **指標**: レスポンス時間、スループット

### 4. セキュリティテスト
- **対象**: 認証、権限制御、データ保護
- **ツール**: OWASP ZAP, Snyk
- **チェック項目**: SQL injection, XSS, CSRF

### テストデータ管理
```typescript
interface TestDataManager {
  // テスト用ドキュメント生成
  generateTestDocuments(count: number, type: DocumentType): Document[]
  
  // モックAPIレスポンス
  mockCrawlerResponse(url: string): CrawlResult
  
  // テストユーザー・チーム作成
  createTestTeam(memberCount: number): Team
  
  // テストデータクリーンアップ
  cleanupTestData(): Promise<void>
}
```

### CLIテスト環境構成
```typescript
// test/setup.ts
interface TestEnvironment {
  // テスト用一時ディレクトリ
  tempDir: string
  
  // テスト用設定
  testConfig: DocsSettings
  
  // モックサービス
  mockCrawler: MockCrawlerService
  mockClaudeAPI: MockClaudeAPI
  
  // テストデータ
  sampleDocuments: Document[]
  sampleSearchResults: SearchResult[]
}

// テスト用設定例
const testConfig: DocsSettings = {
  cacheDirectory: './test-cache',
  maxCacheSize: 100, // MB
  defaultLanguage: 'ja',
  searchResultLimit: 10,
  enableSemanticSearch: false, // テスト時は無効
  crawlTimeout: 5000,
  maxDepth: 2,
  respectRobotsTxt: false, // テスト時は無効
  enableAIEnhancement: false // テスト時はモック使用
}
```

この設計により、スケーラブルで保守性の高いドキュメント統合システムを構築し、開発者の生産性向上を実現します。