// Advanced formatting utilities for @docs results

import { SearchResult, DocumentSummary } from '../types';

export interface FormattingOptions {
  format: 'markdown' | 'plain' | 'json' | 'compact';
  maxSnippetLength: number;
  showSources: boolean;
  showCodeExamples: boolean;
  highlightQuery: boolean;
  maxResults: number;
  includeMetadata: boolean;
  showRelevanceScore: boolean;
}

export const DEFAULT_FORMATTING_OPTIONS: FormattingOptions = {
  format: 'markdown',
  maxSnippetLength: 200,
  showSources: true,
  showCodeExamples: true,
  highlightQuery: true,
  maxResults: 5,
  includeMetadata: false,
  showRelevanceScore: false
};

export class DocsFormatter {
  /**
   * Format search results with advanced options
   */
  static formatSearchResults(
    results: SearchResult[], 
    query: string, 
    options: Partial<FormattingOptions> = {}
  ): string {
    const opts = { ...DEFAULT_FORMATTING_OPTIONS, ...options };
    const limitedResults = results.slice(0, opts.maxResults);

    switch (opts.format) {
      case 'compact':
        return this.formatCompact(limitedResults, query, opts);
      case 'plain':
        return this.formatPlain(limitedResults, query, opts);
      case 'json':
        return this.formatJSON(limitedResults, opts);
      case 'markdown':
      default:
        return this.formatMarkdown(limitedResults, query, opts);
    }
  }

  /**
   * Format as Markdown with rich formatting
   */
  private static formatMarkdown(
    results: SearchResult[], 
    query: string, 
    opts: FormattingOptions
  ): string {
    if (results.length === 0) {
      return this.formatNoResults(query, opts.format);
    }

    let output = `# 📚 ドキュメント検索結果: "${query}"\n\n`;
    
    // Summary
    output += `${results.length}件の結果が見つかりました\n\n`;
    
    results.forEach((result, index) => {
      // Header with framework badge
      const frameworkBadge = this.getFrameworkBadge(result.context.framework);
      output += `## ${index + 1}. ${result.title} ${frameworkBadge}\n\n`;
      
      // Source info
      if (opts.showSources) {
        output += `**ソース:** ${result.documentTitle}`;
        if (opts.showRelevanceScore) {
          output += ` | **関連度:** ${(result.relevanceScore * 100).toFixed(0)}%`;
        }
        output += '\n\n';
      }
      
      // Content snippet
      const snippet = this.formatSnippet(result.snippet, result.highlights, opts);
      output += `${snippet}\n\n`;
      
      // Code examples
      if (opts.showCodeExamples && result.context.codeExamples.length > 0) {
        output += `### 💻 コード例\n\n`;
        result.context.codeExamples.slice(0, 2).forEach(example => {
          output += `\`\`\`${example.language}\n${example.code}\n\`\`\`\n`;
          if (example.description) {
            output += `*${example.description}*\n\n`;
          }
        });
      }
      
      // Related topics
      if (result.context.relatedTopics.length > 0) {
        output += `**関連トピック:** ${result.context.relatedTopics.slice(0, 3).join(', ')}\n\n`;
      }
      
      // Link
      if (result.url && opts.showSources) {
        output += `[📖 詳細を読む](${result.url})\n\n`;
      }
      
      // Metadata
      if (opts.includeMetadata) {
        output += `<details>\n<summary>メタデータ</summary>\n\n`;
        output += `- カテゴリ: ${result.context.category}\n`;
        output += `- フレームワーク: ${result.context.framework}\n`;
        output += `- 関連度スコア: ${result.relevanceScore.toFixed(3)}\n`;
        output += `</details>\n\n`;
      }
      
      if (index < results.length - 1) {
        output += '---\n\n';
      }
    });
    
    // Footer with suggestions
    output += this.getFooterSuggestions(query, results);
    
    return output;
  }

  /**
   * Format as compact Markdown
   */
  private static formatCompact(
    results: SearchResult[], 
    query: string, 
    opts: FormattingOptions
  ): string {
    if (results.length === 0) {
      return this.formatNoResults(query, opts.format);
    }

    let output = `📚 **"${query}"** の検索結果 (${results.length}件)\n\n`;
    
    results.forEach((result, index) => {
      const frameworkBadge = this.getFrameworkBadge(result.context.framework);
      output += `**${index + 1}. ${result.title}** ${frameworkBadge}\n`;
      
      const snippet = this.truncateText(result.snippet, 100);
      output += `${snippet}\n`;
      
      if (result.url) {
        output += `[詳細](${result.url}) `;
      }
      
      if (opts.showRelevanceScore) {
        output += `(${(result.relevanceScore * 100).toFixed(0)}%)`;
      }
      
      output += '\n\n';
    });
    
    return output;
  }

  /**
   * Format as plain text
   */
  private static formatPlain(
    results: SearchResult[], 
    query: string, 
    opts: FormattingOptions
  ): string {
    if (results.length === 0) {
      return `"${query}" の検索結果が見つかりませんでした。`;
    }

    let output = `"${query}" の検索結果 (${results.length}件):\n\n`;
    
    results.forEach((result, index) => {
      output += `${index + 1}. ${result.title}\n`;
      output += `   フレームワーク: ${result.context.framework}\n`;
      
      if (opts.showSources) {
        output += `   ソース: ${result.documentTitle}\n`;
      }
      
      const snippet = this.truncateText(result.snippet, opts.maxSnippetLength);
      output += `   ${snippet}\n`;
      
      if (result.url) {
        output += `   URL: ${result.url}\n`;
      }
      
      output += '\n';
    });
    
    return output;
  }

  /**
   * Format as JSON
   */
  private static formatJSON(results: SearchResult[], opts: FormattingOptions): string {
    const formattedResults = results.map(result => ({
      title: result.title,
      framework: result.context.framework,
      source: result.documentTitle,
      snippet: this.truncateText(result.snippet, opts.maxSnippetLength),
      url: result.url,
      category: result.context.category,
      ...(opts.showRelevanceScore && { relevanceScore: result.relevanceScore }),
      ...(opts.showCodeExamples && result.context.codeExamples.length > 0 && {
        codeExamples: result.context.codeExamples.slice(0, 2)
      }),
      ...(opts.includeMetadata && {
        metadata: {
          highlights: result.highlights,
          relatedTopics: result.context.relatedTopics
        }
      })
    }));

    return JSON.stringify({
      query: results.length > 0 ? 'search query' : '',
      totalResults: results.length,
      results: formattedResults
    }, null, 2);
  }

  /**
   * Format snippet with highlighting
   */
  private static formatSnippet(
    snippet: string, 
    highlights: any[], 
    opts: FormattingOptions
  ): string {
    let formatted = this.truncateText(snippet, opts.maxSnippetLength);
    
    if (opts.highlightQuery && highlights.length > 0) {
      // Apply highlights in reverse order to maintain positions
      const sortedHighlights = [...highlights].sort((a, b) => b.start - a.start);
      
      for (const highlight of sortedHighlights) {
        if (highlight.start < formatted.length) {
          const before = formatted.substring(0, highlight.start);
          const highlighted = `**${highlight.text}**`;
          const after = formatted.substring(Math.min(highlight.end, formatted.length));
          formatted = before + highlighted + after;
        }
      }
    }
    
    return formatted;
  }

  /**
   * Get framework badge emoji
   */
  private static getFrameworkBadge(framework: string): string {
    const badges: Record<string, string> = {
      'react': '⚛️',
      'vue': '💚',
      'angular': '🅰️',
      'svelte': '🔥',
      'nextjs': '▲',
      'nuxt': '💚',
      'typescript': '🔷',
      'nodejs': '💚',
      'javascript': '💛',
      'python': '🐍',
      'java': '☕',
      'csharp': '💜',
      'go': '🐹',
      'rust': '🦀',
      'php': '🐘',
      'ruby': '💎'
    };
    
    return badges[framework.toLowerCase()] || '📦';
  }

  /**
   * Truncate text with ellipsis
   */
  private static truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }
    
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    
    if (lastSpace > maxLength * 0.7) {
      return truncated.substring(0, lastSpace) + '...';
    }
    
    return truncated + '...';
  }

  /**
   * Format no results message
   */
  private static formatNoResults(query: string, format: string): string {
    const base = `"${query}" に関するドキュメントが見つかりませんでした。`;
    
    if (format === 'markdown') {
      return `# 🔍 検索結果なし\n\n${base}\n\n` +
             `## 💡 提案\n\n` +
             `- スペルを確認して、異なるキーワードを試してください\n` +
             `- \`@docs list\` で利用可能なドキュメントを確認\n` +
             `- より広範囲な検索用語を使用\n` +
             `- CLIでドキュメントソースを追加: \`claudecode-docs docs add <url>\`\n`;
    }
    
    return base;
  }

  /**
   * Get footer suggestions
   */
  private static getFooterSuggestions(query: string, results: SearchResult[]): string {
    let footer = `## 💡 ヒント\n\n`;
    
    if (results.length > 0) {
      const frameworks = [...new Set(results.map(r => r.context.framework))];
      
      if (frameworks.length > 1) {
        footer += `- 特定のフレームワークでフィルター: \`@docs ${frameworks[0]} ${query}\`\n`;
      }
      
      footer += `- より多くの結果: \`@docs ${query} examples\`\n`;
      footer += `- 関連ドキュメント: \`@docs list ${frameworks[0]}\`\n`;
    }
    
    footer += `- ヘルプ: \`@docs help\`\n`;
    footer += `- 状況確認: \`@docs status\`\n`;
    
    return footer;
  }

  /**
   * Format document list
   */
  static formatDocumentList(
    documents: DocumentSummary[], 
    options: Partial<FormattingOptions> = {}
  ): string {
    const opts = { ...DEFAULT_FORMATTING_OPTIONS, ...options };
    
    if (documents.length === 0) {
      return opts.format === 'markdown' 
        ? '# 📚 ドキュメントなし\n\nインストールされているドキュメントがありません。'
        : 'インストールされているドキュメントがありません。';
    }
    
    if (opts.format === 'json') {
      return JSON.stringify({ 
        total: documents.length,
        documents: documents.map(doc => ({
          id: doc.id.substring(0, 8),
          title: doc.title,
          framework: doc.framework,
          type: doc.type,
          pageCount: doc.pageCount,
          lastUpdated: doc.lastUpdated
        }))
      }, null, 2);
    }
    
    let output = '';
    
    if (opts.format === 'markdown') {
      output = `# 📚 利用可能なドキュメント\n\n`;
      output += `**合計:** ${documents.length} のドキュメントソース\n\n`;
      
      // Group by framework
      const grouped = documents.reduce((acc, doc) => {
        if (!acc[doc.framework]) {
          acc[doc.framework] = [];
        }
        acc[doc.framework].push(doc);
        return acc;
      }, {} as Record<string, DocumentSummary[]>);
      
      for (const [framework, docs] of Object.entries(grouped)) {
        const badge = this.getFrameworkBadge(framework);
        output += `## ${badge} ${framework.toUpperCase()}\n\n`;
        
        docs.forEach(doc => {
          const typeIcon = doc.type === 'prebuilt' ? '📦' : '📄';
          const lastUpdated = doc.lastUpdated.toLocaleDateString('ja-JP');
          
          output += `- ${typeIcon} **${doc.title}**\n`;
          output += `  - ID: \`${doc.id.substring(0, 8)}...\`\n`;
          output += `  - ページ数: ${doc.pageCount}\n`;
          output += `  - 更新日: ${lastUpdated}\n\n`;
        });
      }
    } else {
      output = `利用可能なドキュメント (${documents.length} ソース):\n\n`;
      documents.forEach(doc => {
        const typeIcon = doc.type === 'prebuilt' ? '[事前]' : '[カスタム]';
        output += `${typeIcon} ${doc.framework}: ${doc.title} (${doc.pageCount} ページ)\n`;
      });
    }
    
    return output;
  }
}