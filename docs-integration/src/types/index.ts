// Core data models and interfaces

export interface Document {
  id: string;
  title: string;
  url: string;
  type: 'prebuilt' | 'custom';
  framework: string;
  version?: string | undefined;
  description: string;
  crawlDate: Date;
  lastUpdated: Date;
  teamShared: boolean;
  teamId?: string | undefined;
  metadata: DocumentMetadata;
  content: DocumentContent[];
  status: 'active' | 'updating' | 'error';
}

export interface DocumentMetadata {
  language: string;
  tags: string[];
  category: string;
  officialSource: boolean;
  crawlDepth: number;
  pageCount: number;
  size: number;
}

export interface DocumentContent {
  id: string;
  path: string;
  title: string;
  content: string;
  htmlContent: string;
  headings: Heading[];
  codeBlocks: CodeBlock[];
  links: Link[];
  embeddings: number[];
  url?: string | undefined;
  metadata?: DocumentMetadata | undefined;
}

export interface Heading {
  level: number;
  text: string;
  id?: string | undefined;
}

export interface CodeBlock {
  language: string;
  code: string;
  caption?: string | undefined;
}

export interface Link {
  text: string;
  url: string;
  external: boolean;
}

export interface SearchResult {
  documentId: string;
  documentTitle: string;
  contentId: string;
  sectionId?: string | undefined;
  title: string;
  snippet: string;
  relevanceScore: number;
  source: string;
  url: string;
  context: SearchContext;
  highlights: TextHighlight[];
}

export interface SearchContext {
  framework: string;
  category: string;
  relatedTopics: string[];
  codeExamples: CodeExample[];
}

export interface CodeExample {
  language: string;
  code: string;
  description: string;
}

export interface TextHighlight {
  start: number;
  end: number;
  text: string;
}

export interface DocsSettings {
  // Local settings
  cacheDirectory: string;
  maxCacheSize: number;
  defaultLanguage: string;
  
  // Search settings
  searchResultLimit: number;
  enableSemanticSearch: boolean;
  
  // Crawling settings
  crawlTimeout: number;
  maxDepth: number;
  respectRobotsTxt: boolean;
  
  // AI integration settings
  claudeApiKey?: string | undefined;
  enableAIEnhancement: boolean;
  
  // Team settings (optional)
  teamId?: string | undefined;
  sharedDocsPath?: string | undefined;
}

export interface CrawlOptions {
  maxDepth: number;
  includePatterns: string[];
  excludePatterns: string[];
  followExternalLinks: boolean;
  extractCodeBlocks: boolean;
  respectRobotsTxt: boolean;
}

export interface DocumentSource {
  name: string;
  url: string;
  options?: CrawlOptions;
}

export interface DocumentUpdate {
  title?: string;
  description?: string;
  metadata?: Partial<DocumentMetadata>;
}

export interface SearchQuery {
  query: string;
  documentIds?: string[] | undefined;
  framework?: string | undefined;
  category?: string | undefined;
  limit?: number | undefined;
}

export interface CrawlResult {
  success: boolean;
  document?: Document;
  error?: string;
  pagesProcessed: number;
  totalPages: number;
}

export interface ExtractedContent {
  title: string;
  content: string;
  htmlContent: string;
  headings: Heading[];
  codeBlocks: CodeBlock[];
  links: Link[];
}

export interface StructuredDocument {
  url: string;
  title: string;
  content: ExtractedContent;
  metadata: DocumentMetadata;
}

export interface CrawlStatus {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'error';
  progress: number;
  message: string;
}

export interface DocsResponse {
  results: SearchResult[];
  totalResults: number;
  query: string;
  processingTime: number;
}

export interface DocumentSummary {
  id: string;
  title: string;
  framework: string;
  type: 'prebuilt' | 'custom';
  lastUpdated: Date;
  pageCount: number;
}

export interface DocumentOption {
  id: string;
  title: string;
  description: string;
  framework: string;
}

export interface DocumentFilter {
  framework?: string;
  type?: 'prebuilt' | 'custom';
  teamShared?: boolean;
}

// Error types
export enum CrawlErrorType {
  NETWORK_ERROR = 'network_error',
  PERMISSION_DENIED = 'permission_denied',
  INVALID_URL = 'invalid_url',
  CONTENT_TOO_LARGE = 'content_too_large',
  RATE_LIMITED = 'rate_limited'
}

export interface CrawlError {
  type: CrawlErrorType;
  message: string;
  url: string;
  retryable: boolean;
  suggestedAction: string;
}

export enum SearchErrorType {
  INDEX_UNAVAILABLE = 'index_unavailable',
  QUERY_TOO_COMPLEX = 'query_too_complex',
  NO_RESULTS = 'no_results',
  SERVICE_TIMEOUT = 'service_timeout'
}

export interface SearchError {
  type: SearchErrorType;
  message: string;
  query: string;
  suggestions: string[];
}

export enum AuthErrorType {
  UNAUTHORIZED = 'unauthorized',
  FORBIDDEN = 'forbidden',
  TOKEN_EXPIRED = 'token_expired',
  TEAM_ACCESS_DENIED = 'team_access_denied'
}

export interface RetryConfig {
  maxRetries: number;
  backoffStrategy: 'exponential' | 'linear' | 'fixed';
  baseDelay: number;
  maxDelay: number;
  retryableErrors: string[];
}

export interface FallbackStrategy {
  useCachedResults: boolean;
  suggestAlternatives: boolean;
  showPartialResults: boolean;
  switchToOfflineMode: boolean;
}