// Document service for managing documents

import { DocumentModel } from '../models/document.model';
import { getDatabaseManager } from '../models/database';
import { 
  Document,
  DocumentSource,
  DocumentUpdate,
  SearchQuery,
  SearchResult,
  DocumentFilter,
  DocumentSummary,
  DocumentContent
} from '../types';
import { DocumentService as IDocumentService } from '../types/services';
import { WebCrawlerService } from './crawler.service';
import { SearchService } from './search.service';

export class DocumentService implements IDocumentService {
  private documentModel: DocumentModel;
  private crawlerService: WebCrawlerService;
  private searchService: SearchService;

  constructor() {
    const dbManager = getDatabaseManager();
    this.documentModel = new DocumentModel(dbManager);
    this.crawlerService = new WebCrawlerService();
    this.searchService = new SearchService();
  }

  async addDocument(source: DocumentSource): Promise<Document> {
    // Crawl the document source
    const crawlResult = await this.crawlerService.crawlSite(source.url, source.options || {
      maxDepth: 3,
      includePatterns: [],
      excludePatterns: [],
      followExternalLinks: false,
      extractCodeBlocks: true,
      respectRobotsTxt: true
    });

    if (!crawlResult.success || !crawlResult.document) {
      throw new Error(`Failed to crawl document: ${crawlResult.error}`);
    }

    // Update document with provided name
    const documentData = {
      ...crawlResult.document,
      title: source.name || crawlResult.document.title
    };

    // Save document to database
    const document = await this.documentModel.create(documentData);

    // Index document for search
    const structuredDoc = await this.crawlerService.structureContent(document.content[0]);
    await this.searchService.indexDocument(structuredDoc);

    return document;
  }


  async getDocument(documentId: string): Promise<Document> {
    const document = await this.documentModel.findById(documentId);
    if (!document) {
      throw new Error(`Document not found: ${documentId}`);
    }
    return document;
  }

  async updateDocument(documentId: string, updates: DocumentUpdate): Promise<Document> {
    const updatedDocument = await this.documentModel.update(documentId, updates);
    if (!updatedDocument) {
      throw new Error(`Document not found: ${documentId}`);
    }
    return updatedDocument;
  }

  async deleteDocument(documentId: string): Promise<void> {
    const deleted = await this.documentModel.delete(documentId);
    if (!deleted) {
      throw new Error(`Document not found: ${documentId}`);
    }
  }

  async listDocuments(filter?: DocumentFilter): Promise<DocumentSummary[]> {
    return this.documentModel.findAll(filter);
  }

  async refreshDocument(documentId: string): Promise<Document> {
    // Get existing document
    const existingDoc = await this.getDocument(documentId);
    
    // Re-crawl the document
    const crawlResult = await this.crawlerService.crawlSite(existingDoc.url, {
      maxDepth: existingDoc.metadata.crawlDepth,
      includePatterns: [],
      excludePatterns: [],
      followExternalLinks: false,
      extractCodeBlocks: true,
      respectRobotsTxt: true
    });

    if (!crawlResult.success || !crawlResult.document) {
      throw new Error(`Failed to refresh document: ${crawlResult.error}`);
    }

    // Update document content
    const updates: DocumentUpdate = {
      metadata: {
        ...existingDoc.metadata,
        pageCount: crawlResult.document.content.length,
        size: crawlResult.document.content.reduce((sum, page) => sum + page.content.length, 0)
      }
    };

    const updatedDocument = await this.updateDocument(documentId, updates);

    // Re-index for search
    const structuredDoc = await this.crawlerService.structureContent(updatedDocument.content[0]);
    await this.searchService.indexDocument(structuredDoc);

    return updatedDocument;
  }

  async getDocumentsByFramework(framework: string): Promise<DocumentSummary[]> {
    return this.listDocuments({ framework });
  }

  async getSharedDocuments(_teamId: string): Promise<DocumentSummary[]> {
    return this.listDocuments({ teamShared: true });
  }

  async shareDocument(documentId: string, _teamId: string): Promise<Document> {
    // For now, just mark as shared without team-specific logic
    const doc = await this.getDocument(documentId);
    return { ...doc, teamShared: true };
  }

  async unshareDocument(documentId: string): Promise<Document> {
    // For now, just mark as not shared
    const doc = await this.getDocument(documentId);
    return { ...doc, teamShared: false };
  }

  async getDocumentStats(): Promise<{
    total: number;
    byFramework: Record<string, number>;
    byType: Record<string, number>;
    totalSize: number;
  }> {
    const documents = await this.listDocuments();
    
    const stats = {
      total: documents.length,
      byFramework: {} as Record<string, number>,
      byType: {} as Record<string, number>,
      totalSize: 0
    };

    for (const doc of documents) {
      // Count by framework
      stats.byFramework[doc.framework] = (stats.byFramework[doc.framework] || 0) + 1;
      
      // Count by type
      stats.byType[doc.type] = (stats.byType[doc.type] || 0) + 1;
      
      // Get full document to calculate size
      try {
        const fullDoc = await this.getDocument(doc.id);
        stats.totalSize += fullDoc.metadata.size;
      } catch {
        // Skip if document can't be loaded
      }
    }

    return stats;
  }

  async searchDocuments(query: SearchQuery): Promise<SearchResult[]> {
    return await this.searchService.search(query);
  }

  async getDocumentContent(documentId: string): Promise<DocumentContent[]> {
    const document = await this.documentModel.findById(documentId);
    if (!document) {
      return [];
    }
    return document.content;
  }

  async validateDocumentUrl(url: string): Promise<{ valid: boolean; error?: string }> {
    try {
      new URL(url);
      
      // Try to fetch the URL to see if it's accessible
      const response = await fetch(url, { method: 'HEAD' });
      if (!response.ok) {
        return { valid: false, error: `URL returned ${response.status}: ${response.statusText}` };
      }
      
      return { valid: true };
    } catch (error) {
      return { valid: false, error: `Invalid URL: ${error}` };
    }
  }
}