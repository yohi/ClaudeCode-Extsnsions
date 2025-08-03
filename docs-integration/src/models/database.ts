// SQLite database connection and schema management

import Database from 'better-sqlite3';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { homedir } from 'os';

/**
 * SQLite database manager for the documentation system
 * Handles schema creation, migrations, and performance optimization
 */
export class DatabaseManager {
  private db: Database.Database | null = null;
  private dbPath: string;

  /**
   * Initialize database manager
   * @param dbPath Optional custom database path, defaults to ~/.claudecode/docs.db
   */
  constructor(dbPath?: string) {
    // Default to ~/.claudecode/docs.db
    this.dbPath = dbPath || join(homedir(), '.claudecode', 'docs.db');
    
    // Ensure directory exists
    const dbDir = join(this.dbPath, '..');
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
    }
  }

  /**
   * Initialize database connection and schema
   * Sets up WAL mode for better concurrency and foreign key constraints
   */
  async initialize(): Promise<void> {
    if (this.db) {
      return;
    }

    this.db = new Database(this.dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    
    await this.createTables();
    await this.createIndexes();
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Documents table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        url TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL CHECK (type IN ('prebuilt', 'custom')),
        framework TEXT NOT NULL,
        version TEXT,
        description TEXT NOT NULL,
        crawl_date INTEGER NOT NULL,
        last_updated INTEGER NOT NULL,
        team_shared INTEGER NOT NULL DEFAULT 0,
        team_id TEXT,
        status TEXT NOT NULL CHECK (status IN ('active', 'updating', 'error')) DEFAULT 'active',
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `);

    // Document metadata table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS document_metadata (
        document_id TEXT PRIMARY KEY,
        language TEXT NOT NULL,
        tags TEXT, -- JSON array
        category TEXT NOT NULL,
        official_source INTEGER NOT NULL DEFAULT 0,
        crawl_depth INTEGER NOT NULL DEFAULT 0,
        page_count INTEGER NOT NULL DEFAULT 0,
        size INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      )
    `);

    // Document content table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS document_content (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL,
        path TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        html_content TEXT NOT NULL,
        headings TEXT, -- JSON array
        code_blocks TEXT, -- JSON array
        links TEXT, -- JSON array
        embeddings TEXT, -- JSON array
        created_at INTEGER NOT NULL DEFAULT (unixepoch()),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      )
    `);

    // Search index table (for FTS)
    this.db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS search_index USING fts5(
        content_id,
        document_id,
        title,
        content,
        tokenize = 'porter'
      )
    `);

    // Settings table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('string', 'number', 'boolean', 'json')),
        updated_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `);

    // Cache table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cache (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        expires_at INTEGER,
        created_at INTEGER NOT NULL DEFAULT (unixepoch())
      )
    `);

    // Crawl history table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS crawl_history (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL,
        url TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'error')),
        progress INTEGER NOT NULL DEFAULT 0,
        message TEXT,
        started_at INTEGER NOT NULL DEFAULT (unixepoch()),
        completed_at INTEGER,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      )
    `);
  }

  private async createIndexes(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Performance indexes - using a transaction for atomic creation
    const transaction = this.db.transaction(() => {
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_documents_framework ON documents(framework)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_documents_team_shared ON documents(team_shared)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_document_content_document_id ON document_content(document_id)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_document_content_path ON document_content(path)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_document_content_title ON document_content(title)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_crawl_history_status ON crawl_history(status)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_crawl_history_document_id ON crawl_history(document_id)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_cache_expires_at ON cache(expires_at)`);
      this.db!.exec(`CREATE INDEX IF NOT EXISTS idx_settings_key ON settings(key)`);
    });
    
    transaction();
  }

  /**
   * Run database schema migrations
   * Checks current version and applies necessary updates
   */
  async migrate(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Check current schema version
    const versionRow = this.db.prepare('SELECT value FROM settings WHERE key = ?').get('schema_version') as { value: string } | undefined;
    const currentVersion = versionRow ? parseInt(versionRow.value) : 0;

    // Run migrations
    if (currentVersion < 1) {
      // Initial migration - tables already created in initialize()
      this.setSetting('schema_version', '1', 'number');
    }

    // Future migrations would go here
    // if (currentVersion < 2) { ... }
  }

  private setSetting(key: string, value: string, type: string): void {
    if (!this.db) throw new Error('Database not initialized');
    
    this.db.prepare(`
      INSERT OR REPLACE INTO settings (key, value, type, updated_at) 
      VALUES (?, ?, ?, unixepoch())
    `).run(key, value, type);
  }

  getDatabase(): Database.Database {
    if (!this.db) throw new Error('Database not initialized');
    return this.db;
  }

  async close(): Promise<void> {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }

  async backup(backupPath: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.backup(backupPath);
  }

  async vacuum(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    this.db.exec('VACUUM');
  }

  async cleanupExpiredCache(): Promise<number> {
    if (!this.db) throw new Error('Database not initialized');
    const result = this.db.prepare('DELETE FROM cache WHERE expires_at IS NOT NULL AND expires_at < unixepoch()').run();
    return result.changes;
  }

  /**
   * Optimize database performance by running ANALYZE
   */
  async analyze(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    this.db.exec('ANALYZE');
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<{ size: number; pageCount: number; pageSize: number }> {
    if (!this.db) throw new Error('Database not initialized');
    
    const pageCount = this.db.prepare('PRAGMA page_count').get() as { page_count: number };
    const pageSize = this.db.prepare('PRAGMA page_size').get() as { page_size: number };
    
    return {
      size: pageCount.page_count * pageSize.page_size,
      pageCount: pageCount.page_count,
      pageSize: pageSize.page_size
    };
  }
}

// Singleton instance
let dbManager: DatabaseManager | null = null;

export function getDatabaseManager(dbPath?: string): DatabaseManager {
  if (!dbManager) {
    dbManager = new DatabaseManager(dbPath);
  }
  return dbManager;
}