// Data validation utilities

import { DocsSettings, CrawlOptions, SearchQuery, DocumentMetadata } from '../types';

export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function validateUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function validateDocsSettings(settings: DocsSettings): void {
  if (!settings.cacheDirectory || typeof settings.cacheDirectory !== 'string') {
    throw new ValidationError('Cache directory must be a non-empty string', 'cacheDirectory');
  }

  if (!Number.isInteger(settings.maxCacheSize) || settings.maxCacheSize <= 0) {
    throw new ValidationError('Max cache size must be a positive integer', 'maxCacheSize');
  }

  if (!settings.defaultLanguage || typeof settings.defaultLanguage !== 'string') {
    throw new ValidationError('Default language must be a non-empty string', 'defaultLanguage');
  }

  if (!Number.isInteger(settings.searchResultLimit) || settings.searchResultLimit <= 0) {
    throw new ValidationError('Search result limit must be a positive integer', 'searchResultLimit');
  }

  if (typeof settings.enableSemanticSearch !== 'boolean') {
    throw new ValidationError('Enable semantic search must be a boolean', 'enableSemanticSearch');
  }

  if (!Number.isInteger(settings.crawlTimeout) || settings.crawlTimeout <= 0) {
    throw new ValidationError('Crawl timeout must be a positive integer', 'crawlTimeout');
  }

  if (!Number.isInteger(settings.maxDepth) || settings.maxDepth <= 0) {
    throw new ValidationError('Max depth must be a positive integer', 'maxDepth');
  }

  if (typeof settings.respectRobotsTxt !== 'boolean') {
    throw new ValidationError('Respect robots.txt must be a boolean', 'respectRobotsTxt');
  }

  if (settings.claudeApiKey !== undefined && typeof settings.claudeApiKey !== 'string') {
    throw new ValidationError('Claude API key must be a string', 'claudeApiKey');
  }

  if (typeof settings.enableAIEnhancement !== 'boolean') {
    throw new ValidationError('Enable AI enhancement must be a boolean', 'enableAIEnhancement');
  }

  if (settings.teamId !== undefined && typeof settings.teamId !== 'string') {
    throw new ValidationError('Team ID must be a string', 'teamId');
  }

  if (settings.sharedDocsPath !== undefined && typeof settings.sharedDocsPath !== 'string') {
    throw new ValidationError('Shared docs path must be a string', 'sharedDocsPath');
  }
}

export function validateCrawlOptions(options: CrawlOptions): void {
  if (!Number.isInteger(options.maxDepth) || options.maxDepth <= 0) {
    throw new ValidationError('Max depth must be a positive integer', 'maxDepth');
  }

  if (!Array.isArray(options.includePatterns)) {
    throw new ValidationError('Include patterns must be an array', 'includePatterns');
  }

  if (!Array.isArray(options.excludePatterns)) {
    throw new ValidationError('Exclude patterns must be an array', 'excludePatterns');
  }

  if (typeof options.followExternalLinks !== 'boolean') {
    throw new ValidationError('Follow external links must be a boolean', 'followExternalLinks');
  }

  if (typeof options.extractCodeBlocks !== 'boolean') {
    throw new ValidationError('Extract code blocks must be a boolean', 'extractCodeBlocks');
  }

  if (typeof options.respectRobotsTxt !== 'boolean') {
    throw new ValidationError('Respect robots.txt must be a boolean', 'respectRobotsTxt');
  }
}

export function validateSearchQuery(query: SearchQuery): void {
  if (!query.query || typeof query.query !== 'string' || query.query.trim().length === 0) {
    throw new ValidationError('Query must be a non-empty string', 'query');
  }

  if (query.documentIds !== undefined && !Array.isArray(query.documentIds)) {
    throw new ValidationError('Document IDs must be an array', 'documentIds');
  }

  if (query.framework !== undefined && typeof query.framework !== 'string') {
    throw new ValidationError('Framework must be a string', 'framework');
  }

  if (query.category !== undefined && typeof query.category !== 'string') {
    throw new ValidationError('Category must be a string', 'category');
  }

  if (query.limit !== undefined && (!Number.isInteger(query.limit) || query.limit <= 0)) {
    throw new ValidationError('Limit must be a positive integer', 'limit');
  }
}

export function validateDocumentMetadata(metadata: DocumentMetadata): void {
  if (!metadata.language || typeof metadata.language !== 'string') {
    throw new ValidationError('Language must be a non-empty string', 'language');
  }

  if (!Array.isArray(metadata.tags)) {
    throw new ValidationError('Tags must be an array', 'tags');
  }

  if (!metadata.category || typeof metadata.category !== 'string') {
    throw new ValidationError('Category must be a non-empty string', 'category');
  }

  if (typeof metadata.officialSource !== 'boolean') {
    throw new ValidationError('Official source must be a boolean', 'officialSource');
  }

  if (!Number.isInteger(metadata.crawlDepth) || metadata.crawlDepth < 0) {
    throw new ValidationError('Crawl depth must be a non-negative integer', 'crawlDepth');
  }

  if (!Number.isInteger(metadata.pageCount) || metadata.pageCount < 0) {
    throw new ValidationError('Page count must be a non-negative integer', 'pageCount');
  }

  if (!Number.isInteger(metadata.size) || metadata.size < 0) {
    throw new ValidationError('Size must be a non-negative integer', 'size');
  }
}

export function sanitizeQuery(query: string): string {
  if (typeof query !== 'string') {
    throw new ValidationError('Query must be a string');
  }
  return query.trim().replace(/[<>&"']/g, '');
}

export function sanitizeUrl(url: string): string {
  if (typeof url !== 'string' || url.trim().length === 0) {
    throw new ValidationError('URL must be a non-empty string');
  }
  
  try {
    const parsed = new URL(url.trim());
    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new ValidationError('URL must use HTTP or HTTPS protocol');
    }
    return parsed.toString();
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    throw new ValidationError('Invalid URL format');
  }
}

/**
 * Validates and sanitizes file paths to prevent directory traversal
 */
export function sanitizePath(path: string): string {
  if (typeof path !== 'string') {
    throw new ValidationError('Path must be a string');
  }
  
  // Remove directory traversal attempts
  const sanitized = path.replace(/\.\./g, '').replace(/[\/\\]+/g, '/');
  
  if (sanitized.length === 0) {
    throw new ValidationError('Path cannot be empty after sanitization');
  }
  
  return sanitized;
}

/**
 * Validates database identifiers to prevent SQL injection
 */
export function validateId(id: string): void {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new ValidationError('ID must be a non-empty string');
  }
  
  // UUID v4 format validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    throw new ValidationError('ID must be a valid UUID v4');
  }
}