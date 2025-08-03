// Search service for document content

import { getDatabaseManager } from '../models/database';
import {
  SearchQuery,
  SearchResult,
  StructuredDocument,
  TextHighlight
} from '../types';
import { SearchService as ISearchService, SearchContext } from '../types/services';

// Internal search result row type
interface SearchResultRow {
  content_id: string;
  document_id: string;
  title: string;
  content: string;
  document_title: string;
  url: string;
  framework: string;
  category?: string;
  rank: number;
}

export class SearchService implements ISearchService {
  private db = getDatabaseManager();

  async indexDocument(document: StructuredDocument): Promise<void> {
    const database = this.db.getDatabase();
    
    // For now, we'll just update the search index with the main content
    // In a production system, you might want to index each page separately
    const contentId = `${document.url}-main`;
    
    database.prepare(`
      INSERT OR REPLACE INTO search_index (content_id, document_id, title, content)
      VALUES (?, ?, ?, ?)
    `).run(
      contentId,
      document.url, // Using URL as document ID for now
      document.title,
      document.content.content
    );
  }

  async search(query: SearchQuery, _context?: SearchContext): Promise<SearchResult[]> {
    const database = this.db.getDatabase();
    
    // Build FTS query
    let ftsQuery = this.buildFTSQuery(query.query);
    let sqlQuery = `
      SELECT 
        si.content_id,
        si.document_id,
        si.title,
        si.content,
        d.title as document_title,
        d.url,
        d.framework,
        dm.category,
        bm25(search_index) as rank
      FROM search_index si
      LEFT JOIN documents d ON si.document_id = d.id
      LEFT JOIN document_metadata dm ON d.id = dm.document_id
      WHERE search_index MATCH ?
    `;
    
    const params: any[] = [ftsQuery];
    
    // Add filters
    if (query.framework) {
      sqlQuery += ' AND d.framework = ?';
      params.push(query.framework);
    }
    
    if (query.category) {
      sqlQuery += ' AND dm.category = ?';
      params.push(query.category);
    }
    
    if (query.documentIds && query.documentIds.length > 0) {
      const placeholders = query.documentIds.map(() => '?').join(',');
      sqlQuery += ` AND d.id IN (${placeholders})`;
      params.push(...query.documentIds);
    }
    
    // Add ordering and limit
    sqlQuery += ' ORDER BY rank DESC';
    
    if (query.limit) {
      sqlQuery += ' LIMIT ?';
      params.push(query.limit);
    } else {
      sqlQuery += ' LIMIT 20'; // Default limit
    }
    
    const rows = database.prepare(sqlQuery).all(...params);
    
    return rows.map((row: unknown) => this.mapRowToSearchResult(row as SearchResultRow, query.query));
  }

  async semanticSearch(query: string, _embeddings: number[]): Promise<SearchResult[]> {
    // TODO: Implement semantic search using embeddings
    // For now, fall back to regular search
    return this.search({ query });
  }

  async crossDocumentSearch(query: string, documentIds: string[]): Promise<SearchResult[]> {
    return this.search({ query, documentIds });
  }

  async searchSuggestions(partialQuery: string): Promise<string[]> {
    const database = this.db.getDatabase();
    
    // Get common terms from the index that start with the partial query
    const suggestions = database.prepare(`
      SELECT DISTINCT title
      FROM search_index
      WHERE title LIKE ? OR content LIKE ?
      LIMIT 10
    `).all(`%${partialQuery}%`, `%${partialQuery}%`);
    
    return suggestions.map((row: unknown) => (row as { title: string }).title);
  }

  async getRelatedContent(documentId: string, limit: number = 5): Promise<SearchResult[]> {
    const database = this.db.getDatabase();
    
    // Get the document's content to find related documents
    const doc = database.prepare(`
      SELECT title, content FROM search_index WHERE document_id = ?
    `).get(documentId) as { title: string; content: string } | undefined;
    
    if (!doc) {
      return [];
    }
    
    // Extract key terms from the document
    const keyTerms = this.extractKeyTerms(doc.content);
    
    if (keyTerms.length === 0) {
      return [];
    }
    
    // Search for documents containing these key terms
    const ftsQuery = keyTerms.map(term => `"${term}"`).join(' OR ');
    
    const results = await this.search({
      query: ftsQuery,
      limit
    });
    
    // Filter out the original document
    return results.filter(result => result.documentId !== documentId);
  }

  private buildFTSQuery(query: string): string {
    // Clean and prepare query for FTS
    const cleanQuery = query.trim().replace(/[^\w\s"]/g, ' ');
    
    // If query contains quotes, preserve them for exact phrase matching
    if (cleanQuery.includes('"')) {
      return cleanQuery;
    }
    
    // Split into terms and add prefix matching
    const terms = cleanQuery.split(/\s+/).filter(term => term.length > 2);
    
    if (terms.length === 0) {
      return cleanQuery;
    }
    
    // Use OR for multiple terms, with prefix matching
    return terms.map(term => `${term}*`).join(' OR ');
  }

  private mapRowToSearchResult(row: SearchResultRow, originalQuery: string): SearchResult {
    const snippet = this.generateSnippet(row.content, originalQuery);
    const highlights = this.generateHighlights(snippet, originalQuery);
    
    return {
      documentId: row.document_id,
      documentTitle: row.document_title || 'Unknown Document',
      contentId: row.content_id,
      title: row.title,
      snippet,
      relevanceScore: row.rank || 0,
      source: row.document_title || 'Unknown',
      url: row.url || '',
      context: {
        framework: row.framework || 'unknown',
        category: row.category || 'general',
        relatedTopics: [], // TODO: Extract related topics
        codeExamples: [] // TODO: Extract code examples
      },
      highlights
    };
  }

  private generateSnippet(content: string, query: string, maxLength: number = 200): string {
    const queryTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 2);
    
    if (queryTerms.length === 0) {
      return content.substring(0, maxLength) + (content.length > maxLength ? '...' : '');
    }
    
    // Find the best position to show the snippet (where most query terms appear)
    const contentLower = content.toLowerCase();
    let bestPosition = 0;
    let bestScore = 0;
    
    for (let i = 0; i < content.length - maxLength; i += 50) {
      const section = contentLower.substring(i, i + maxLength);
      const score = queryTerms.reduce((sum, term) => {
        return sum + (section.includes(term) ? 1 : 0);
      }, 0);
      
      if (score > bestScore) {
        bestScore = score;
        bestPosition = i;
      }
    }
    
    const snippet = content.substring(bestPosition, bestPosition + maxLength);
    const prefix = bestPosition > 0 ? '...' : '';
    const suffix = (bestPosition + maxLength) < content.length ? '...' : '';
    
    return prefix + snippet + suffix;
  }

  private generateHighlights(snippet: string, query: string): TextHighlight[] {
    const highlights: TextHighlight[] = [];
    const queryTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 2);
    
    const snippetLower = snippet.toLowerCase();
    
    for (const term of queryTerms) {
      let index = 0;
      while ((index = snippetLower.indexOf(term, index)) !== -1) {
        highlights.push({
          start: index,
          end: index + term.length,
          text: snippet.substring(index, index + term.length)
        });
        index += term.length;
      }
    }
    
    // Sort highlights by position and merge overlapping ones
    highlights.sort((a, b) => a.start - b.start);
    
    const mergedHighlights: TextHighlight[] = [];
    for (const highlight of highlights) {
      const last = mergedHighlights[mergedHighlights.length - 1];
      
      if (last && highlight.start <= last.end) {
        // Merge overlapping highlights
        last.end = Math.max(last.end, highlight.end);
        last.text = snippet.substring(last.start, last.end);
      } else {
        mergedHighlights.push(highlight);
      }
    }
    
    return mergedHighlights;
  }

  private extractKeyTerms(content: string): string[] {
    // Simple key term extraction
    // In production, you might want to use more sophisticated NLP
    
    const words = content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && word.length < 20);
    
    // Count word frequencies
    const wordCounts = new Map<string, number>();
    for (const word of words) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
    
    // Get most frequent words
    const sortedWords = Array.from(wordCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
    
    return sortedWords;
  }
}