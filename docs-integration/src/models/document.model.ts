// Document data access layer

import Database from 'better-sqlite3';
import { DatabaseManager } from './database';
import { 
  Document, 
  DocumentContent, 
  DocumentFilter,
  DocumentUpdate,
  DocumentSummary 
} from '../types';
import { v4 as uuidv4 } from 'uuid';

// Internal database row types
interface DatabaseDocumentRow {
  id: string;
  title: string;
  url: string;
  type: 'prebuilt' | 'custom';
  framework: string;
  version?: string;
  description: string;
  crawl_date: number;
  last_updated: number;
  team_shared: number;
  team_id?: string;
  status: 'active' | 'updating' | 'error';
  language: string;
  tags: string;
  category: string;
  official_source: number;
  crawl_depth: number;
  page_count: number;
  size: number;
}

interface DatabaseContentRow {
  id: string;
  document_id: string;
  path: string;
  title: string;
  content: string;
  html_content: string;
  headings: string;
  code_blocks: string;
  links: string;
  embeddings: string;
}

export class DocumentModel {
  constructor(private db: DatabaseManager) {}

  async create(document: Omit<Document, 'id' | 'crawlDate' | 'lastUpdated'>): Promise<Document> {
    const database = this.db.getDatabase();
    const now = Math.floor(Date.now() / 1000);
    const id = uuidv4();

    const newDocument: Document = {
      ...document,
      id,
      crawlDate: new Date(now * 1000),
      lastUpdated: new Date(now * 1000)
    };

    const transaction = database.transaction(() => {
      // Insert document
      database.prepare(`
        INSERT INTO documents (
          id, title, url, type, framework, version, description,
          crawl_date, last_updated, team_shared, team_id, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newDocument.id,
        newDocument.title,
        newDocument.url,
        newDocument.type,
        newDocument.framework,
        newDocument.version,
        newDocument.description,
        now,
        now,
        newDocument.teamShared ? 1 : 0,
        newDocument.teamId,
        newDocument.status
      );

      // Insert metadata
      database.prepare(`
        INSERT INTO document_metadata (
          document_id, language, tags, category, official_source,
          crawl_depth, page_count, size
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        newDocument.id,
        newDocument.metadata.language,
        JSON.stringify(newDocument.metadata.tags),
        newDocument.metadata.category,
        newDocument.metadata.officialSource ? 1 : 0,
        newDocument.metadata.crawlDepth,
        newDocument.metadata.pageCount,
        newDocument.metadata.size
      );

      // Insert content
      for (const content of newDocument.content) {
        this.insertContent(database, newDocument.id, content);
      }
    });

    transaction();
    return newDocument;
  }

  private insertContent(database: Database.Database, documentId: string, content: DocumentContent): void {
    database.prepare(`
      INSERT INTO document_content (
        id, document_id, path, title, content, html_content,
        headings, code_blocks, links, embeddings
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      content.id,
      documentId,
      content.path,
      content.title,
      content.content,
      content.htmlContent,
      JSON.stringify(content.headings),
      JSON.stringify(content.codeBlocks),
      JSON.stringify(content.links),
      JSON.stringify(content.embeddings)
    );

    // Add to search index
    database.prepare(`
      INSERT INTO search_index (content_id, document_id, title, content)
      VALUES (?, ?, ?, ?)
    `).run(content.id, documentId, content.title, content.content);
  }

  async findById(id: string): Promise<Document | null> {
    const database = this.db.getDatabase();
    
    const documentRow = database.prepare(`
      SELECT d.*, m.language, m.tags, m.category, m.official_source,
             m.crawl_depth, m.page_count, m.size
      FROM documents d
      LEFT JOIN document_metadata m ON d.id = m.document_id
      WHERE d.id = ?
    `).get(id);

    if (!documentRow) return null;

    const contentRows = database.prepare(`
      SELECT * FROM document_content WHERE document_id = ? ORDER BY path
    `).all(id);

    return this.mapRowToDocument(documentRow as DatabaseDocumentRow, contentRows as DatabaseContentRow[]);
  }

  async findAll(filter?: DocumentFilter): Promise<DocumentSummary[]> {
    const database = this.db.getDatabase();
    let query = `
      SELECT d.id, d.title, d.framework, d.type, d.last_updated,
             m.page_count
      FROM documents d
      LEFT JOIN document_metadata m ON d.id = m.document_id
      WHERE d.status = 'active'
    `;
    
    const params: any[] = [];

    if (filter?.framework) {
      query += ' AND d.framework = ?';
      params.push(filter.framework);
    }

    if (filter?.type) {
      query += ' AND d.type = ?';
      params.push(filter.type);
    }

    if (filter?.teamShared !== undefined) {
      query += ' AND d.team_shared = ?';
      params.push(filter.teamShared ? 1 : 0);
    }

    query += ' ORDER BY d.last_updated DESC';

    const rows = database.prepare(query).all(...params);
    return rows.map((row: any) => ({
      id: row.id,
      title: row.title,
      framework: row.framework,
      type: row.type,
      lastUpdated: new Date(row.last_updated * 1000),
      pageCount: row.page_count || 0
    }));
  }

  async update(id: string, updates: DocumentUpdate): Promise<Document | null> {
    const database = this.db.getDatabase();
    const now = Math.floor(Date.now() / 1000);

    const setClauses: string[] = [];
    const params: any[] = [];

    if (updates.title) {
      setClauses.push('title = ?');
      params.push(updates.title);
    }

    if (updates.description) {
      setClauses.push('description = ?');
      params.push(updates.description);
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    setClauses.push('last_updated = ?');
    params.push(now);
    params.push(id);

    const transaction = database.transaction(() => {
      database.prepare(`
        UPDATE documents SET ${setClauses.join(', ')} WHERE id = ?
      `).run(...params);

      if (updates.metadata) {
        const metadataUpdates: string[] = [];
        const metadataParams: any[] = [];

        if (updates.metadata.language) {
          metadataUpdates.push('language = ?');
          metadataParams.push(updates.metadata.language);
        }

        if (updates.metadata.tags) {
          metadataUpdates.push('tags = ?');
          metadataParams.push(JSON.stringify(updates.metadata.tags));
        }

        if (updates.metadata.category) {
          metadataUpdates.push('category = ?');
          metadataParams.push(updates.metadata.category);
        }

        if (metadataUpdates.length > 0) {
          metadataParams.push(id);
          database.prepare(`
            UPDATE document_metadata SET ${metadataUpdates.join(', ')} 
            WHERE document_id = ?
          `).run(...metadataParams);
        }
      }
    });

    transaction();
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const database = this.db.getDatabase();

    const transaction = database.transaction(() => {
      // Delete from search index
      database.prepare('DELETE FROM search_index WHERE document_id = ?').run(id);
      
      // Delete document (cascades to metadata and content)
      return database.prepare('DELETE FROM documents WHERE id = ?').run(id);
    });

    const result = transaction();
    return (result as any).changes > 0;
  }

  async addContent(documentId: string, content: DocumentContent): Promise<void> {
    const database = this.db.getDatabase();
    this.insertContent(database, documentId, content);
  }

  async updateContent(contentId: string, updates: Partial<DocumentContent>): Promise<void> {
    const database = this.db.getDatabase();
    
    const setClauses: string[] = [];
    const params: any[] = [];

    if (updates.title) {
      setClauses.push('title = ?');
      params.push(updates.title);
    }

    if (updates.content) {
      setClauses.push('content = ?');
      params.push(updates.content);
    }

    if (updates.htmlContent) {
      setClauses.push('html_content = ?');
      params.push(updates.htmlContent);
    }

    if (setClauses.length === 0) return;

    setClauses.push('updated_at = unixepoch()');
    params.push(contentId);

    database.prepare(`
      UPDATE document_content SET ${setClauses.join(', ')} WHERE id = ?
    `).run(...params);

    // Update search index
    if (updates.title || updates.content) {
      database.prepare(`
        UPDATE search_index SET title = ?, content = ? WHERE content_id = ?
      `).run(updates.title || '', updates.content || '', contentId);
    }
  }

  async getContentByDocumentId(documentId: string): Promise<DocumentContent[]> {
    const database = this.db.getDatabase();
    
    const rows = database.prepare(`
      SELECT * FROM document_content WHERE document_id = ? ORDER BY path
    `).all(documentId);

    return rows.map((row: unknown) => this.mapRowToContent(row as DatabaseContentRow));
  }

  private mapRowToDocument(documentRow: DatabaseDocumentRow, contentRows: DatabaseContentRow[]): Document {
    return {
      id: documentRow.id,
      title: documentRow.title,
      url: documentRow.url,
      type: documentRow.type,
      framework: documentRow.framework,
      version: documentRow.version,
      description: documentRow.description,
      crawlDate: new Date(documentRow.crawl_date * 1000),
      lastUpdated: new Date(documentRow.last_updated * 1000),
      teamShared: documentRow.team_shared === 1,
      teamId: documentRow.team_id,
      status: documentRow.status,
      metadata: {
        language: documentRow.language || 'en',
        tags: documentRow.tags ? JSON.parse(documentRow.tags) : [],
        category: documentRow.category || 'general',
        officialSource: documentRow.official_source === 1,
        crawlDepth: documentRow.crawl_depth || 0,
        pageCount: documentRow.page_count || 0,
        size: documentRow.size || 0
      },
      content: contentRows.map(this.mapRowToContent)
    };
  }

  private mapRowToContent(row: DatabaseContentRow): DocumentContent {
    return {
      id: row.id,
      path: row.path,
      title: row.title,
      content: row.content,
      htmlContent: row.html_content,
      headings: row.headings ? JSON.parse(row.headings) : [],
      codeBlocks: row.code_blocks ? JSON.parse(row.code_blocks) : [],
      links: row.links ? JSON.parse(row.links) : [],
      embeddings: row.embeddings ? JSON.parse(row.embeddings) : []
    };
  }
}