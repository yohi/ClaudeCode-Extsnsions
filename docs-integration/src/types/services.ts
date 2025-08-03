// Service interfaces

import {
  Document,
  DocumentSource,
  DocumentUpdate,
  SearchQuery,
  SearchResult,
  CrawlOptions,
  CrawlResult,
  ExtractedContent,
  StructuredDocument,
  CrawlStatus,
  DocsResponse,
  DocumentSummary,
  DocumentOption,
  DocumentFilter,
  DocsSettings
} from './index';

export interface DocsCommand {
  handleDocsQuery(query: string): Promise<DocsResponse>;
  listAvailableDocs(): Promise<DocumentSummary[]>;
  displaySearchResults(results: SearchResult[]): void;
  promptDocumentSelection(options: DocumentOption[]): Promise<string>;
}

export interface ManagementCommands {
  addDocument(url: string, options?: CrawlOptions): Promise<void>;
  listDocuments(filter?: DocumentFilter): void;
  removeDocument(documentId: string): Promise<void>;
  updateDocument(documentId: string): Promise<void>;
  configureSettings(settings: DocsSettings): Promise<void>;
}

export interface DocumentService {
  addDocument(source: DocumentSource): Promise<Document>;
  searchDocuments(query: SearchQuery): Promise<SearchResult[]>;
  getDocument(documentId: string): Promise<Document>;
  updateDocument(documentId: string, updates: DocumentUpdate): Promise<Document>;
  deleteDocument(documentId: string): Promise<void>;
}

export interface CrawlerService {
  crawlSite(url: string, options: CrawlOptions): Promise<CrawlResult>;
  extractContent(html: string): Promise<ExtractedContent>;
  structureContent(content: ExtractedContent): Promise<StructuredDocument>;
  getCrawlStatus(crawlId: string): Promise<CrawlStatus>;
}

export interface SearchService {
  indexDocument(document: StructuredDocument): Promise<void>;
  search(query: SearchQuery, context?: SearchContext): Promise<SearchResult[]>;
  semanticSearch(query: string, embeddings: number[]): Promise<SearchResult[]>;
  crossDocumentSearch(query: string, documentIds: string[]): Promise<SearchResult[]>;
}

export interface SearchContext {
  framework?: string;
  category?: string;
  currentFile?: string;
  codeContext?: string;
}

export interface CacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  delete(key: string): Promise<void>;
  clear(): Promise<void>;
  size(): Promise<number>;
}

export interface ConfigService {
  getSettings(): Promise<DocsSettings>;
  updateSettings(settings: Partial<DocsSettings>): Promise<void>;
  resetSettings(): Promise<void>;
  validateSettings(settings: DocsSettings): boolean;
}

export interface DatabaseService {
  initialize(): Promise<void>;
  migrate(): Promise<void>;
  close(): Promise<void>;
  backup(path: string): Promise<void>;
  restore(path: string): Promise<void>;
}