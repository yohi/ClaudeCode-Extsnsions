// Document preview and selection functionality for @docs

import { DocumentService } from '../services/document.service';
import { SearchResult, DocumentSummary, DocumentContent } from '../types';
import { DocsFormatter, FormattingOptions } from './formatters';

export interface PreviewOptions {
  format?: 'markdown' | 'plain' | 'json' | undefined;
  maxLength?: number | undefined;
  includeMetadata?: boolean | undefined;
  showFullContent?: boolean | undefined;
  highlightTerms?: string[] | undefined;
}

export interface DocumentSelection {
  documentId: string;
  sectionId?: string | undefined;
  title: string;
  framework: string;
  url?: string | undefined;
  preview: string;
  confidence: number;
}

export class DocumentPreview {
  private documentService: DocumentService;

  constructor() {
    this.documentService = new DocumentService();
  }

  /**
   * Get document preview by ID
   */
  async getDocumentPreview(
    documentId: string, 
    options: PreviewOptions = {}
  ): Promise<string> {
    try {
      const content = await this.documentService.getDocumentContent(documentId);
      if (!content || content.length === 0) {
        return this.formatNotFound(documentId, options.format);
      }

      return this.formatPreview(content[0], options);
    } catch (error) {
      return this.formatError(`Preview error: ${error}`, options.format);
    }
  }

  /**
   * Get interactive document selection from search results
   */
  async getDocumentSelection(
    searchResults: SearchResult[],
    query: string,
    options: PreviewOptions = {}
  ): Promise<DocumentSelection[]> {
    const selections: DocumentSelection[] = [];

    for (const result of searchResults.slice(0, 10)) { // Limit to top 10
      try {
        // Get document content for preview
        const content = await this.documentService.getDocumentContent(result.documentId);
        if (content.length === 0) continue;
        const preview = this.generatePreview(content[0], query, options);
        
        selections.push({
          documentId: result.documentId,
          sectionId: result.sectionId,
          title: result.title,
          framework: result.context.framework,
          url: result.url,
          preview,
          confidence: result.relevanceScore
        });
      } catch (error) {
        // Skip failed previews but log for debugging
        console.warn(`Failed to generate preview for document ${result.documentId}:`, error);
      }
    }

    return selections.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Get document section preview
   */
  async getSectionPreview(
    documentId: string,
    sectionId: string,
    options: PreviewOptions = {}
  ): Promise<string> {
    try {
      const content = await this.documentService.getDocumentContent(documentId);
      const section = content.find((c: DocumentContent) => c.id === sectionId);
      
      if (!section) {
        return this.formatNotFound(`Section ${sectionId}`, options.format);
      }

      return this.formatPreview(section, options);
    } catch (error) {
      return this.formatError(`Section preview error: ${error}`, options.format);
    }
  }

  /**
   * Get quick preview for multiple documents
   */
  async getQuickPreviews(
    documentIds: string[],
    options: PreviewOptions = {}
  ): Promise<Record<string, string>> {
    const previews: Record<string, string> = {};
    
    await Promise.all(
      documentIds.map(async (id) => {
        try {
          previews[id] = await this.getDocumentPreview(id, {
            ...options,
            maxLength: options.maxLength || 150,
            showFullContent: false
          });
        } catch (error) {
          previews[id] = `Preview unavailable: ${error}`;
        }
      })
    );

    return previews;
  }

  /**
   * Search and preview documents in one operation
   */
  async searchWithPreviews(
    query: string,
    framework?: string,
    options: PreviewOptions = {}
  ): Promise<{
    results: SearchResult[];
    selections: DocumentSelection[];
    formattedOutput: string;
  }> {
    // Perform search
    const searchResults = await this.documentService.searchDocuments({
      query,
      framework,
      limit: 8
    });

    // Generate selections with previews
    const selections = await this.getDocumentSelection(searchResults, query, options);

    // Format output using DocsFormatter
    const formatOptions: Partial<FormattingOptions> = {
      format: options.format || 'markdown',
      maxResults: searchResults.length,
      showSources: true,
      showCodeExamples: true,
      highlightQuery: true,
      maxSnippetLength: options.maxLength || 300,
      includeMetadata: options.includeMetadata || false
    };

    const formattedOutput = DocsFormatter.formatSearchResults(searchResults, query, formatOptions);

    return {
      results: searchResults,
      selections,
      formattedOutput
    };
  }

  /**
   * Generate smart document recommendations
   */
  async getRecommendations(
    query: string,
    currentFramework?: string,
    options: PreviewOptions = {}
  ): Promise<DocumentSelection[]> {
    try {
      // Get documents that might be relevant
      const allDocs = await this.documentService.listDocuments(
        currentFramework ? { framework: currentFramework } : undefined
      );

      const recommendations: DocumentSelection[] = [];

      for (const doc of allDocs.slice(0, 5)) {
        try {
          const content = await this.documentService.getDocumentContent(doc.id);
          if (content.length === 0) continue;
          const relevantContent = this.findRelevantContent(content, query);
          
          if (relevantContent) {
            const preview = this.generatePreview(relevantContent, query, options);
            
            recommendations.push({
              documentId: doc.id,
              title: doc.title,
              framework: doc.framework,
              preview,
              confidence: this.calculateRecommendationScore(doc, query)
            });
          }
        } catch (error) {
          console.warn(`Failed to process recommendation for ${doc.id}:`, error);
        }
      }

      return recommendations
        .filter(r => r.confidence > 0.3)
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3);
    } catch (error) {
      console.warn('Failed to generate recommendations:', error);
      return [];
    }
  }

  /**
   * Format document preview
   */
  private formatPreview(content: DocumentContent, options: PreviewOptions): string {
    const format = options.format || 'markdown';
    const maxLength = options.maxLength || 500;
    const showFull = options.showFullContent || false;

    let preview = showFull ? content.content : this.truncateContent(content.content, maxLength);

    // Apply highlighting if terms provided
    if (options.highlightTerms && options.highlightTerms.length > 0) {
      preview = this.applyHighlighting(preview, options.highlightTerms, format);
    }

    if (format === 'markdown') {
      return this.formatMarkdownPreview(content, preview, options);
    } else if (format === 'json') {
      return JSON.stringify({
        id: content.id,
        title: content.title,
        preview: preview,
        metadata: options.includeMetadata ? content.metadata : undefined
      }, null, 2);
    } else {
      return this.formatPlainPreview(content, preview, options);
    }
  }

  /**
   * Format markdown preview
   */
  private formatMarkdownPreview(
    content: DocumentContent, 
    preview: string, 
    options: PreviewOptions
  ): string {
    let output = `# 📄 ${content.title}\n\n`;
    
    if (options.includeMetadata && content.metadata) {
      output += `**カテゴリ:** ${(content.metadata as any).category || 'Unknown'}\n`;
      output += `**言語:** ${(content.metadata as any).language || 'Unknown'}\n\n`;
    }

    output += `${preview}\n\n`;

    if (content.url) {
      output += `[🔗 完全なドキュメントを読む](${content.url})\n`;
    }

    return output;
  }

  /**
   * Format plain text preview
   */
  private formatPlainPreview(
    content: DocumentContent, 
    preview: string, 
    options: PreviewOptions
  ): string {
    let output = `${content.title}\n`;
    output += '='.repeat(content.title.length) + '\n\n';
    
    if (options.includeMetadata && content.metadata) {
      output += `カテゴリ: ${content.metadata.category || 'Unknown'}\n`;
      output += `言語: ${content.metadata.language || 'Unknown'}\n\n`;
    }

    output += `${preview}\n\n`;

    if (content.url) {
      output += `URL: ${content.url}\n`;
    }

    return output;
  }

  /**
   * Generate preview from content
   */
  private generatePreview(
    content: DocumentContent, 
    query: string, 
    options: PreviewOptions
  ): string {
    const maxLength = options.maxLength || 200;
    
    // Try to find relevant section based on query
    const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const contentLower = content.content.toLowerCase();
    
    let bestStart = 0;
    let bestScore = 0;

    // Find the best starting position based on query relevance
    for (let i = 0; i < content.content.length - maxLength; i += 50) {
      const section = contentLower.slice(i, i + maxLength);
      const score = queryWords.reduce((acc, word) => {
        const matches = (section.match(new RegExp(word, 'g')) || []).length;
        return acc + matches;
      }, 0);

      if (score > bestScore) {
        bestScore = score;
        bestStart = i;
      }
    }

    // Generate preview from best position
    let preview = content.content.slice(bestStart, bestStart + maxLength);
    
    // Ensure we don't cut off in the middle of a word
    if (bestStart > 0) {
      const firstSpace = preview.indexOf(' ');
      if (firstSpace > 0) {
        preview = '...' + preview.slice(firstSpace);
      }
    }

    if (bestStart + maxLength < content.content.length) {
      const lastSpace = preview.lastIndexOf(' ');
      if (lastSpace > 0) {
        preview = preview.slice(0, lastSpace) + '...';
      }
    }

    return preview.trim();
  }

  /**
   * Find relevant content sections
   */
  private findRelevantContent(
    contents: DocumentContent[], 
    query: string
  ): DocumentContent | null {
    const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    
    let bestContent: DocumentContent | null = null;
    let bestScore = 0;

    for (const content of contents) {
      const contentLower = content.content.toLowerCase();
      const titleLower = content.title.toLowerCase();
      
      const score = queryWords.reduce((acc, word) => {
        const contentMatches = (contentLower.match(new RegExp(word, 'g')) || []).length;
        const titleMatches = (titleLower.match(new RegExp(word, 'g')) || []).length;
        return acc + contentMatches + (titleMatches * 3); // Title matches are more important
      }, 0);

      if (score > bestScore) {
        bestScore = score;
        bestContent = content;
      }
    }

    return bestScore > 0 ? bestContent : null;
  }

  /**
   * Calculate recommendation score
   */
  private calculateRecommendationScore(doc: DocumentSummary, query: string): number {
    const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    const titleLower = doc.title.toLowerCase();
    
    let score = 0;
    
    // Title relevance
    queryWords.forEach(word => {
      if (titleLower.includes(word)) {
        score += 0.3;
      }
    });

    // Framework relevance
    if (queryWords.some(word => doc.framework.toLowerCase().includes(word))) {
      score += 0.2;
    }

    // Recency bonus
    const daysSinceUpdate = (Date.now() - doc.lastUpdated.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSinceUpdate < 30) {
      score += 0.1;
    }

    // Page count indicator (more comprehensive docs get slight bonus)
    if (doc.pageCount > 10) {
      score += 0.05;
    }

    return Math.min(score, 1.0);
  }

  /**
   * Truncate content intelligently
   */
  private truncateContent(content: string, maxLength: number): string {
    if (content.length <= maxLength) {
      return content;
    }

    const truncated = content.slice(0, maxLength);
    const lastSentence = truncated.lastIndexOf('。');
    const lastPeriod = truncated.lastIndexOf('.');
    const lastSpace = truncated.lastIndexOf(' ');

    const cutoff = Math.max(lastSentence, lastPeriod, lastSpace);
    
    if (cutoff > maxLength * 0.7) {
      return truncated.slice(0, cutoff) + '...';
    }

    return truncated + '...';
  }

  /**
   * Apply highlighting to text
   */
  private applyHighlighting(text: string, terms: string[], format: string): string {
    let highlighted = text;
    
    terms.forEach(term => {
      const regex = new RegExp(`(${this.escapeRegExp(term)})`, 'gi');
      
      if (format === 'markdown') {
        highlighted = highlighted.replace(regex, '**$1**');
      } else {
        highlighted = highlighted.replace(regex, '[HIGHLIGHT]$1[/HIGHLIGHT]');
      }
    });

    return highlighted;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegExp(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Format not found message
   */
  private formatNotFound(identifier: string, format?: string): string {
    const message = `${identifier} が見つかりませんでした。`;
    
    if (format === 'markdown') {
      return `# ❌ Not Found\n\n${message}\n`;
    } else if (format === 'json') {
      return JSON.stringify({ error: 'not_found', message }, null, 2);
    }
    
    return message;
  }

  /**
   * Format error message
   */
  private formatError(error: string, format?: string): string {
    if (format === 'markdown') {
      return `# ❌ Error\n\n${error}\n`;
    } else if (format === 'json') {
      return JSON.stringify({ error: 'preview_error', message: error }, null, 2);
    }
    
    return `Error: ${error}`;
  }
}

// Export singleton instance
let documentPreview: DocumentPreview | null = null;

export function getDocumentPreview(): DocumentPreview {
  if (!documentPreview) {
    documentPreview = new DocumentPreview();
  }
  return documentPreview;
}