// Chat integration for @docs command handler

import { DocumentService } from '../services/document.service';
import { 
  SearchResult,
  DocumentSummary,
  SearchQuery
} from '../types';
import { getDocumentPreview, DocumentSelection, PreviewOptions } from '../chat/preview';
import { getChatConfigManager, ChatDocsConfig } from '../chat/config';

export interface ChatDocsOptions {
  query?: string | undefined;
  framework?: string | undefined;
  category?: string | undefined;
  limit?: number | undefined;
  format?: 'markdown' | 'plain' | 'json' | undefined;
  showSources?: boolean | undefined;
  interactive?: boolean | undefined;
  showPreview?: boolean | undefined;
  previewLength?: number | undefined;
}

export class ChatDocsHandler {
  private documentService: DocumentService;
  private documentPreview = getDocumentPreview();
  private configManager = getChatConfigManager();

  constructor() {
    this.documentService = new DocumentService();
  }

  /**
   * Handle @docs command from chat interface
   * @param input - User input after @docs
   * @param options - Additional options for search and formatting
   * @returns Formatted response for chat
   */
  async handleDocsCommand(input: string, options: ChatDocsOptions = {}): Promise<string> {
    try {
      // Parse input for different @docs command patterns
      const command = this.parseDocsInput(input);
      
      switch (command.type) {
        // ✅ Core Commands - High Value for Prompts
        case 'search':
          return await this.handleSearch(command.query || '', options);
        case 'select':
          return await this.handleSelect(command.query || '', options);
        case 'recommend':
          return await this.handleRecommend(command.query || '', command.framework, options);
        case 'read':
          return await this.handleRead(command.name || '', options);
        
        // 🚫 UI Commands - Redirect to Better Interface
        case 'ui_redirect':
          return this.handleUIRedirect(command.query || '', options);
        
        // 📚 Help - Core Commands Only
        case 'help':
          return this.formatHelp(undefined, command.topic);
        
        default:
          return this.formatHelp();
      }
    } catch (error) {
      return this.formatError(`@docs error: ${error}`);
    }
  }

  /**
   * Handle search queries
   */
  private async handleSearch(query: string, options: ChatDocsOptions): Promise<string> {
    if (!query || query.trim().length === 0) {
      return this.formatHelp('Please provide a search query. Example: `@docs react hooks`');
    }

    // Use preview service for enhanced search with previews
    if (options.showPreview !== false) {
      const previewOptions: PreviewOptions = {
        format: options.format,
        maxLength: options.previewLength || 200,
        highlightTerms: query.split(/\s+/).filter(t => t.length > 2)
      };

      const result = await this.documentPreview.searchWithPreviews(
        query.trim(),
        options.framework,
        previewOptions
      );

      return result.formattedOutput;
    }

    // Fallback to basic search
    const searchQuery: SearchQuery = {
      query: query.trim(),
      framework: options.framework,
      category: options.category,
      limit: options.limit || 5
    };

    const response = await this.documentService.searchDocuments(searchQuery);
    
    if (response.length === 0) {
      return this.formatNoResults(query, options);
    }

    return this.formatSearchResults(response, query, options);
  }

  /**
   * Handle listing available documents
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private async handleList(framework?: string, options: ChatDocsOptions = {}): Promise<string> {
    const filter = framework ? { framework } : undefined;
    const documents = await this.documentService.listDocuments(filter);
    
    return this.formatDocumentList(documents, options);
  }

  /**
   * Handle document preview request
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private async handlePreview(documentId: string, options: ChatDocsOptions): Promise<string> {
    if (!documentId || documentId.trim().length === 0) {
      return this.formatHelp('Please provide a document ID. Example: `@docs preview abc12345`');
    }

    const previewOptions: PreviewOptions = {
      format: options.format,
      maxLength: options.previewLength || 500,
      includeMetadata: true,
      showFullContent: false
    };

    return await this.documentPreview.getDocumentPreview(documentId, previewOptions);
  }

  /**
   * Handle document selection request
   */
  private async handleSelect(query: string, options: ChatDocsOptions): Promise<string> {
    if (!query || query.trim().length === 0) {
      return this.formatHelp('Please provide a search query for selection. Example: `@docs select react hooks`');
    }

    const searchResults = await this.documentService.searchDocuments({
      query: query.trim(),
      framework: options.framework,
      limit: options.limit || 8
    });

    if (searchResults.length === 0) {
      return this.formatNoResults(query, options);
    }

    const previewOptions: PreviewOptions = {
      format: options.format,
      maxLength: options.previewLength || 150
    };

    const selections = await this.documentPreview.getDocumentSelection(
      searchResults,
      query.trim(),
      previewOptions
    );

    return this.formatSelections(selections, query, options);
  }

  /**
   * Handle recommendation request
   */
  private async handleRecommend(query: string, framework: string | undefined, options: ChatDocsOptions): Promise<string> {
    const previewOptions: PreviewOptions = {
      format: options.format,
      maxLength: options.previewLength || 200
    };

    const recommendations = await this.documentPreview.getRecommendations(
      query || 'getting started',
      framework,
      previewOptions
    );

    if (recommendations.length === 0) {
      return this.formatNoRecommendations(query, options);
    }

    return this.formatRecommendations(recommendations, query, options);
  }

  /**
   * Handle adding a new document source
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private async handleAdd(name: string, url: string, options: ChatDocsOptions): Promise<string> {
    if (!name || name.trim().length === 0) {
      return this.formatHelp('Please provide a name for the document source. Example: `@docs add react-docs https://react.dev`');
    }

    if (!url || url.trim().length === 0) {
      return this.formatHelp('Please provide a URL for the document source. Example: `@docs add react-docs https://react.dev`');
    }

    // Validate URL format
    try {
      new URL(url);
    } catch (error) {
      return this.formatError(`Invalid URL format: ${url}`);
    }

    try {
      // Add the document source using the document service
      const document = await this.documentService.addDocument({
        name: name.trim(),
        url: url.trim(),
        options: {
          maxDepth: 3,
          includePatterns: [],
          excludePatterns: [],
          followExternalLinks: false,
          extractCodeBlocks: true,
          respectRobotsTxt: true
        }
      });

      const format = options.format || 'markdown';
      
      if (format === 'markdown') {
        return `# ✅ Document Source Added\n\n` +
               `**Name:** ${name}\n` +
               `**URL:** ${url}\n` +
               `**Document ID:** ${document.id}\n\n` +
               `The document source has been added and will be crawled in the background.\n\n` +
               `Use \`@docs status\` to check crawling progress.\n` +
               `Use \`@docs list\` to see all available documents.`;
      } else if (format === 'json') {
        return JSON.stringify({
          success: true,
          message: 'Document source added successfully',
          documentId: document.id,
          name: name,
          url: url
        }, null, 2);
      } else {
        return `Document source added: ${name} (${url})\nDocument ID: ${document.id}`;
      }

    } catch (error) {
      return this.formatError(`Failed to add document source: ${error}`);
    }
  }

  /**
   * Handle reading a specific document by name
   */
  private async handleRead(name: string, options: ChatDocsOptions): Promise<string> {
    if (!name || name.trim().length === 0) {
      return this.formatHelp('Please provide a document name. Example: `@docs:read/react` or `@docs:read/vue-docs`');
    }

    try {
      // First, try to find the document by exact name match
      const documents = await this.documentService.listDocuments();
      const exactMatch = documents.find(doc => 
        doc.title.toLowerCase() === name.toLowerCase() ||
        doc.framework.toLowerCase() === name.toLowerCase() ||
        doc.id === name
      );

      if (exactMatch) {
        // Get full document to access all properties
        const fullDocument = await this.documentService.getDocument(exactMatch.id);
        const contentArray = await this.documentService.getDocumentContent(exactMatch.id);
        const content = contentArray.map(c => c.content).join('\n\n');
        
        const format = options.format || 'markdown';
        
        if (format === 'markdown') {
          return `# 📖 ${exactMatch.title}\n\n` +
                 `**Framework:** ${exactMatch.framework}\n` +
                 `**Type:** ${exactMatch.type}\n` +
                 `**URL:** ${fullDocument?.url || 'N/A'}\n` +
                 `**Last Updated:** ${new Date(exactMatch.lastUpdated).toLocaleDateString()}\n\n` +
                 `## Description\n\n${fullDocument?.description || 'No description available'}\n\n` +
                 `## Content\n\n${content}\n\n` +
                 `---\n\n` +
                 `💡 Use \`@docs:search/${name}\` to search within this documentation.`;
        } else if (format === 'json') {
          return JSON.stringify({
            document: fullDocument || exactMatch,
            content: content
          }, null, 2);
        } else {
          return `Document: ${exactMatch.title}\n` +
                 `Framework: ${exactMatch.framework}\n` +
                 `URL: ${fullDocument?.url || 'N/A'}\n` +
                 `Description: ${fullDocument?.description || 'No description available'}\n\n` +
                 `Content:\n${content}`;
        }
      }

      // If no exact match, search for similar documents
      const searchResults = await this.documentService.searchDocuments({
        query: name,
        limit: 5
      });

      if (searchResults.length === 0) {
        return this.formatError(`No document found with name "${name}". Use \`@docs:list\` to see available documents.`);
      }

      // Show suggestions
      const format = options.format || 'markdown';
      
      if (format === 'markdown') {
        let output = `# 📚 Document not found: "${name}"\n\n`;
        output += `Did you mean one of these?\n\n`;
        
        searchResults.forEach((result, index) => {
          // SearchResult doesn't have framework, use documentTitle and documentId
          output += `## ${index + 1}. ${result.title}\n\n`;
          output += `**Document:** ${result.documentTitle}\n`;
          output += `**Document ID:** ${result.documentId}\n\n`;
          output += `Use: \`@docs:read/${result.documentId}\`\n\n`;
        });
        
        return output;
      } else {
        let output = `Document not found: "${name}"\n\nSuggestions:\n`;
        searchResults.forEach((result, index) => {
          output += `${index + 1}. ${result.title} (${result.documentTitle}) - ID: ${result.documentId}\n`;
        });
        return output;
      }

    } catch (error) {
      return this.formatError(`Failed to read document: ${error}`);
    }
  }

  /**
   * Handle UI redirect for non-prompt optimized commands
   */
  private handleUIRedirect(command: string, options: ChatDocsOptions): string {
    const format = options.format || 'markdown';
    
    const redirectMessages = {
      config: {
        title: '⚙️ Configuration',
        message: 'Configuration is best managed through the UI for a better experience.',
        actions: [
          'Open ClaudeCode Settings → Extensions → Docs Integration',
          'Use `claude docs config` command in CLI',
          'Edit ~/.claudecode/docs-config.json directly'
        ]
      },
      add: {
        title: '📁 Add Documents',
        message: 'Adding documents is more efficient through the UI.',
        actions: [
          'Open ClaudeCode Settings → Extensions → Docs Integration → Sources',
          'Use `claude docs add <name> <url>` command in CLI',
          'Bulk import through settings interface'
        ]
      },
      list: {
        title: '📋 Document List',
        message: 'Document lists are better viewed in the sidebar.',
        actions: [
          'Open ClaudeCode Sidebar → Docs Integration',
          'Use `claude docs list` command in CLI',
          'Browse by framework in the navigation panel'
        ]
      },
      preview: {
        title: '👁️ Document Preview',
        message: 'Document previews work better in dedicated UI.',
        actions: [
          'Click on documents in search results',
          'Use the dedicated preview panel',
          'Right-click → Preview Document'
        ]
      },
      status: {
        title: '📊 System Status',
        message: 'System information is available in the dashboard.',
        actions: [
          'Open ClaudeCode Dashboard → Extensions → Docs Integration',
          'Check the status bar for quick info',
          'Use `claude docs status` in CLI for detailed stats'
        ]
      },
      help: {
        title: '❓ Help & Documentation',
        message: 'Comprehensive help is available in the documentation.',
        actions: [
          'Press Ctrl+Shift+P → "Docs Integration: Help"',
          'Visit the documentation at [link]',
          'Check README.md in the extension folder'
        ]
      }
    };

    const redirect = redirectMessages[command as keyof typeof redirectMessages];
    
    if (!redirect) {
      return this.formatError(`Unknown UI command: ${command}`);
    }

    if (format === 'markdown') {
      return `# ${redirect.title}\n\n` +
             `💡 **Tip**: ${redirect.message}\n\n` +
             `## Available Options:\n\n` +
             redirect.actions.map((action, index) => `${index + 1}. ${action}`).join('\n') + '\n\n' +
             `---\n\n` +
             `🚀 **For prompt efficiency, use these core commands instead:**\n` +
             `- \`@docs:search/query\` - Search documentation\n` +
             `- \`@docs:read/name\` - Read complete documents\n` +
             `- \`@docs:select/query\` - Interactive selection\n` +
             `- \`@docs:recommend/topic\` - Get recommendations\n`;
    } else if (format === 'json') {
      return JSON.stringify({
        command,
        redirect: redirect.title,
        message: redirect.message,
        actions: redirect.actions,
        coreCommands: ['search', 'read', 'select', 'recommend']
      }, null, 2);
    } else {
      return `${redirect.title}\n` +
             `${redirect.message}\n\n` +
             `Options:\n${redirect.actions.map((action, index) => `${index + 1}. ${action}`).join('\n')}\n\n` +
             `Core commands: search, read, select, recommend`;
    }
  }

  /**
   * Handle status request
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private async handleStatus(): Promise<string> {
    const stats = await this.documentService.getDocumentStats();
    
    return this.formatStatus(stats);
  }

  /**
   * Handle configuration requests
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private async handleConfig(
    subcommand?: string,
    key?: string, 
    value?: string,
    options: ChatDocsOptions = {}
  ): Promise<string> {

    switch (subcommand) {
      case 'show':
      case 'get':
        if (key) {
          return this.formatConfigValue(key, options);
        }
        return this.formatConfigSummary(options);

      case 'set':
        if (!key || value === undefined) {
          return this.formatHelp('設定には \`@docs config set <key> <value>\` の形式を使用してください。', 'config');
        }
        return await this.handleConfigSet(key, value, options);

      case 'reset':
        return await this.handleConfigReset(options);

      case 'help':
        return this.formatHelp(undefined, 'config');

      default:
        return this.formatConfigSummary(options);
    }
  }

  /**
   * Handle config set operation
   */
  private async handleConfigSet(key: string, value: string, options: ChatDocsOptions): Promise<string> {
    try {
      const updates: Partial<ChatDocsConfig> = {};

      // Parse and validate the value based on key
      switch (key) {
        case 'format':
          if (!['markdown', 'plain', 'json'].includes(value)) {
            return this.formatError('フォーマットは markdown, plain, json のいずれかを指定してください。');
          }
          updates.defaultFormat = value as 'markdown' | 'plain' | 'json';
          break;

        case 'previewLength':
          const length = parseInt(value);
          if (isNaN(length) || length < 50 || length > 1000) {
            return this.formatError('プレビュー長は 50-1000 の数値を指定してください。');
          }
          updates.defaultPreviewLength = length;
          break;

        case 'maxResults':
          const maxResults = parseInt(value);
          if (isNaN(maxResults) || maxResults < 1 || maxResults > 20) {
            return this.formatError('最大結果数は 1-20 の数値を指定してください。');
          }
          updates.maxResults = maxResults;
          break;

        case 'showSources':
          updates.showSources = value.toLowerCase() === 'true' || value === '1';
          break;

        case 'showCodeExamples':
          updates.showCodeExamples = value.toLowerCase() === 'true' || value === '1';
          break;

        case 'enablePreview':
          updates.enablePreview = value.toLowerCase() === 'true' || value === '1';
          break;

        case 'highlightQuery':
          updates.highlightQuery = value.toLowerCase() === 'true' || value === '1';
          break;

        case 'language':
          if (!['ja', 'en'].includes(value)) {
            return this.formatError('言語は ja または en を指定してください。');
          }
          updates.language = value as 'ja' | 'en';
          break;

        case 'compactMode':
          updates.compactMode = value.toLowerCase() === 'true' || value === '1';
          break;

        default:
          return this.formatError(`未知の設定項目です: ${key}`);
      }

      // Validate the updates
      const validation = this.configManager.validateConfig(updates);
      if (!validation.valid) {
        return this.formatError(`設定エラー: ${validation.errors.join(', ')}`);
      }

      // Apply the updates
      await this.configManager.updateConfig(updates);

      const format = options.format || 'markdown';
      if (format === 'markdown') {
        return `# ✅ 設定更新完了\n\n\`${key}\` を \`${value}\` に設定しました。\n\n` +
               `現在の設定を確認するには \`@docs config show\` を使用してください。`;
      } else {
        return `設定更新完了: ${key} = ${value}`;
      }

    } catch (error) {
      return this.formatError(`設定の更新に失敗しました: ${error}`);
    }
  }

  /**
   * Handle config reset operation
   */
  private async handleConfigReset(options: ChatDocsOptions): Promise<string> {
    try {
      await this.configManager.resetConfig();
      
      const format = options.format || 'markdown';
      if (format === 'markdown') {
        return `# 🔄 設定リセット完了\n\n設定をデフォルトに戻しました。\n\n` +
               `現在の設定を確認するには \`@docs config show\` を使用してください。`;
      } else {
        return '設定をデフォルトにリセットしました。';
      }
    } catch (error) {
      return this.formatError(`設定のリセットに失敗しました: ${error}`);
    }
  }

  /**
   * Format configuration summary
   */
  private formatConfigSummary(options: ChatDocsOptions): string {
    const format = options.format || 'markdown';
    
    if (format === 'json') {
      return JSON.stringify({
        config: this.configManager.getConfig(),
        options: this.configManager.getConfigOptions()
      }, null, 2);
    }

    if (format === 'markdown') {
      const summary = this.configManager.getConfigSummary();
      return summary + '\n\n' +
             '## 💡 設定変更\n\n' +
             '- `@docs config set <key> <value>` - 設定変更\n' +
             '- `@docs config reset` - デフォルトに戻す\n' +
             '- `@docs config help` - 設定ヘルプ\n';
    }

    // Plain text format
    const config = this.configManager.getConfig();
    return `@docs 設定:\n` +
           `- フォーマット: ${config.defaultFormat}\n` +
           `- プレビュー長: ${config.defaultPreviewLength}\n` +
           `- 最大結果数: ${config.maxResults}\n` +
           `- ソース表示: ${config.showSources}\n` +
           `- プレビュー機能: ${config.enablePreview}\n`;
  }

  /**
   * Format specific configuration value
   */
  private formatConfigValue(key: string, options: ChatDocsOptions): string {
    const config = this.configManager.getConfig();
    const value = (config as any)[key];
    
    if (value === undefined) {
      return this.formatError(`設定項目が見つかりません: ${key}`);
    }

    const format = options.format || 'markdown';
    
    if (format === 'json') {
      return JSON.stringify({ [key]: value }, null, 2);
    }

    if (format === 'markdown') {
      return `# ⚙️ 設定値\n\n**${key}:** \`${value}\`\n`;
    }

    return `${key}: ${value}`;
  }

  /**
   * Handle help request
   * @deprecated UI Command - Redirected to UI for better experience
   */
  // @ts-ignore - Preserved for potential future use
  private handleHelp(topic?: string): string {
    return this.formatHelp(undefined, topic);
  }

  /**
   * Parse @docs input to determine command type and parameters
   * Supports both legacy format (@docs command) and new format (@docs:function/args)
   */
  private parseDocsInput(input: string): { 
    type: string; 
    query?: string | undefined; 
    framework?: string | undefined;
    documentId?: string | undefined;
    subcommand?: string | undefined;
    key?: string | undefined;
    value?: string | undefined;
    topic?: string | undefined;
    name?: string | undefined;
    url?: string | undefined;
  } {
    const trimmed = input.trim();
    
    // Check for new format: @docs:function/args
    if (trimmed.includes(':')) {
      return this.parseNewFormatDocsInput(trimmed);
    }
    
    // Legacy format parsing
    const lowerTrimmed = trimmed.toLowerCase();
    
    if (!lowerTrimmed || lowerTrimmed === 'help' || lowerTrimmed === '?') {
      return { type: 'help' };
    }
    
    if (lowerTrimmed === 'list' || lowerTrimmed.startsWith('list ')) {
      return { type: 'ui_redirect', query: 'list' };
    }
    
    if (lowerTrimmed.startsWith('preview ')) {
      return { type: 'ui_redirect', query: 'preview' };
    }
    
    if (lowerTrimmed.startsWith('select ')) {
      const query = trimmed.slice(7); // Remove 'select '
      return { type: 'select', query };
    }
    
    if (lowerTrimmed.startsWith('recommend') || lowerTrimmed.startsWith('rec ')) {
      const queryStart = lowerTrimmed.startsWith('rec ') ? 4 : 9;
      const query = trimmed.slice(queryStart);
      return { type: 'recommend', query };
    }

    if (lowerTrimmed.startsWith('add ')) {
      return { type: 'ui_redirect', query: 'add' };
    }

    if (lowerTrimmed.startsWith('config ') || lowerTrimmed === 'config') {
      return { type: 'ui_redirect', query: 'config' };
    }

    if (lowerTrimmed.startsWith('help ')) {
      return { type: 'ui_redirect', query: 'help' };
    }
    
    if (lowerTrimmed === 'status') {
      return { type: 'ui_redirect', query: 'status' };
    }
    
    // Default to search
    return { type: 'search', query: trimmed };
  }

  /**
   * Parse new format @docs:function/args
   */
  private parseNewFormatDocsInput(input: string): {
    type: string;
    query?: string | undefined;
    framework?: string | undefined;
    documentId?: string | undefined;
    subcommand?: string | undefined;
    key?: string | undefined;
    value?: string | undefined;
    topic?: string | undefined;
    name?: string | undefined;
    url?: string | undefined;
  } {
    // Remove @docs: prefix if present
    const cleaned = input.replace(/^@?docs:/, '');
    
    // Split by first '/' to get function and args
    const slashIndex = cleaned.indexOf('/');
    
    if (slashIndex === -1) {
      // No args, just function
      const func = cleaned.trim().toLowerCase();
      return this.mapFunctionToType(func);
    }
    
    const func = cleaned.slice(0, slashIndex).trim().toLowerCase();
    const args = cleaned.slice(slashIndex + 1).trim();
    
    return this.mapFunctionToType(func, args);
  }

  /**
   * Map function name to type with arguments
   * Core Commands Only: search, read, select, recommend
   */
  private mapFunctionToType(func: string, args?: string): {
    type: string;
    query?: string | undefined;
    framework?: string | undefined;
    documentId?: string | undefined;
    subcommand?: string | undefined;
    key?: string | undefined;
    value?: string | undefined;
    topic?: string | undefined;
    name?: string | undefined;
    url?: string | undefined;
  } {
    switch (func) {
      // ✅ Core Commands (High Value for Prompts)
      case 'search':
        return { type: 'search', query: args || '' };
      
      case 'read':
        return { type: 'read', name: args || '' };
      
      case 'select':
        return { type: 'select', query: args || '' };
      
      case 'recommend':
      case 'rec':
        return { type: 'recommend', query: args || '' };
      
      // 🚫 UI Commands (Redirect to UI)
      case 'config':
        return { type: 'ui_redirect', query: 'config' };
      
      case 'add':
        return { type: 'ui_redirect', query: 'add' };
      
      case 'list':
        return { type: 'ui_redirect', query: 'list' };
      
      case 'preview':
        return { type: 'ui_redirect', query: 'preview' };
      
      case 'status':
        return { type: 'ui_redirect', query: 'status' };
      
      case 'help':
        return { type: 'ui_redirect', query: 'help' };
      
      default:
        // If function not recognized, treat as search
        return { type: 'search', query: `${func} ${args || ''}`.trim() };
    }
  }

  /**
   * Format search results for chat display
   */
  private formatSearchResults(results: SearchResult[], query: string, options: ChatDocsOptions): string {
    // Import DocsFormatter dynamically to avoid circular dependencies
    const { DocsFormatter } = require('../chat/formatters');
    
    const formatOptions = {
      format: options.format || 'markdown',
      maxResults: options.limit || 5,
      showSources: options.showSources !== false,
      maxSnippetLength: 200,
      showCodeExamples: true,
      highlightQuery: true,
      includeMetadata: false,
      showRelevanceScore: false
    };
    
    return DocsFormatter.formatSearchResults(results, query, formatOptions);
  }


  /**
   * Format document list
   */
  private formatDocumentList(documents: DocumentSummary[], options: ChatDocsOptions): string {
    // Import DocsFormatter dynamically to avoid circular dependencies
    const { DocsFormatter } = require('../chat/formatters');
    
    const formatOptions = {
      format: options.format || 'markdown',
      maxSnippetLength: 200,
      showSources: true,
      showCodeExamples: false,
      highlightQuery: false,
      maxResults: documents.length,
      includeMetadata: false,
      showRelevanceScore: false
    };
    
    return DocsFormatter.formatDocumentList(documents, formatOptions);
  }

  /**
   * Format system status
   */
  private formatStatus(stats: any): string {
    return `# 📊 System Status\n\n` +
           `**Total Documents:** ${stats.total}\n\n` +
           `**By Framework:**\n` +
           Object.entries(stats.byFramework)
             .map(([framework, count]) => `- ${framework}: ${count}`)
             .join('\n') + '\n\n' +
           `**By Type:**\n` +
           Object.entries(stats.byType)
             .map(([type, count]) => `- ${type}: ${count}`)
             .join('\n') + '\n\n' +
           `**Total Size:** ${(stats.totalSize / 1024 / 1024).toFixed(1)} MB\n`;
  }

  /**
   * Format help message - Optimized for Core Commands
   */
  private formatHelp(message?: string, topic?: string): string {
    if (topic === 'config') {
      return this.formatConfigHelp(message);
    }

    let help = `# 🚀 @docs Core Commands (Prompt Optimized)\n\n`;
    
    if (message) {
      help += `${message}\n\n`;
    }
    
    help += `## ⚡ Core Commands - High Value for Prompts\n\n`;
    
    help += `### 🔍 Essential Commands\n`;
    help += `- \`@docs:search/query\` - **Search documentation** (Most Important)\n`;
    help += `- \`@docs:read/name\` - **Read complete documents** (High Value)\n`;
    help += `- \`@docs:select/query\` - **Interactive selection** (Curated Results)\n`;
    help += `- \`@docs:recommend/topic\` - **Smart recommendations** (Discovery)\n\n`;
    
    help += `## 📋 UI Commands - Better in Settings/Sidebar\n\n`;
    help += `These commands redirect to UI for better experience:\n`;
    help += `- \`@docs:config/*\` → Use ClaudeCode Settings\n`;
    help += `- \`@docs:add/*\` → Use Settings → Sources\n`;
    help += `- \`@docs:list/*\` → Use Sidebar Navigation\n`;
    help += `- \`@docs:preview/*\` → Click in search results\n`;
    help += `- \`@docs:status\` → Use Dashboard\n`;
    help += `- \`@docs:help\` → Use Documentation\n\n`;
    
    help += `## 💡 Usage Examples\n\n`;
    help += `**Search for specific information:**\n`;
    help += `\`@docs:search/react useState\` - Find useState documentation\n\n`;
    
    help += `**Read complete documentation:**\n`;
    help += `\`@docs:read/react\` - Load entire React docs\n\n`;
    
    help += `**Interactive selection:**\n`;
    help += `\`@docs:select/typescript types\` - Choose from TypeScript options\n\n`;
    
    help += `**Get recommendations:**\n`;
    help += `\`@docs:recommend/vue\` - Discover Vue.js resources\n\n`;
    
    help += `## 🎯 Optimization Tips\n\n`;
    help += `- **Use Core Commands** for prompt efficiency\n`;
    help += `- **Specific queries** get better results than broad ones\n`;
    help += `- **Framework names** help filter relevant content\n`;
    help += `- **Manage settings** through ClaudeCode UI, not prompts\n`;
    
    help += `\n---\n\n`;
    help += `💡 **Legacy format still works**: \`@docs react hooks\` = \`@docs:search/react hooks\`\n`;
    
    return help;
  }

  /**
   * Format configuration help message
   */
  private formatConfigHelp(message?: string): string {
    let help = `# ⚙️ @docs Configuration Help\n\n`;
    
    if (message) {
      help += `${message}\n\n`;
    }
    
    help += `## 設定コマンド\n\n`;
    help += `- \`@docs config\` または \`@docs config show\` - 現在の設定を表示\n`;
    help += `- \`@docs config set <key> <value>\` - 設定値を変更\n`;
    help += `- \`@docs config get <key>\` - 特定の設定値を取得\n`;
    help += `- \`@docs config reset\` - 設定をデフォルトに戻す\n\n`;
    
    help += `## 設定可能な項目\n\n`;
    
    const options = this.configManager.getConfigOptions();
    
    help += `### 表示設定\n`;
    help += `- \`format\` - 出力フォーマット (${options.format.join(', ')})\n`;
    help += `- \`previewLength\` - プレビュー長 (${options.previewLength.min}-${options.previewLength.max}, デフォルト: ${options.previewLength.default})\n`;
    help += `- \`maxResults\` - 最大結果数 (${options.maxResults.min}-${options.maxResults.max}, デフォルト: ${options.maxResults.default})\n`;
    help += `- \`showSources\` - ソース表示 (true/false)\n`;
    help += `- \`showCodeExamples\` - コード例表示 (true/false)\n\n`;
    
    help += `### 検索設定\n`;
    help += `- \`enablePreview\` - プレビュー機能 (true/false)\n`;
    help += `- \`highlightQuery\` - クエリハイライト (true/false)\n\n`;
    
    help += `### UI設定\n`;
    help += `- \`language\` - 言語 (${options.language.join(', ')})\n`;
    help += `- \`compactMode\` - コンパクトモード (true/false)\n\n`;
    
    help += `## 設定例\n\n`;
    help += `- \`@docs config set format plain\` - プレーンテキスト形式に変更\n`;
    help += `- \`@docs config set maxResults 10\` - 最大結果数を10に設定\n`;
    help += `- \`@docs config set previewLength 300\` - プレビュー長を300文字に設定\n`;
    help += `- \`@docs config set enablePreview false\` - プレビュー機能を無効化\n`;
    help += `- \`@docs config set language en\` - 言語を英語に変更\n\n`;
    
    help += `## 注意事項\n\n`;
    help += `- 設定値は即座に適用されます\n`;
    help += `- 無効な値を指定するとエラーが表示されます\n`;
    help += `- \`@docs config reset\` ですべての設定をデフォルトに戻せます\n`;
    
    return help;
  }

  /**
   * Format no results message
   */
  private formatNoResults(query: string, options: ChatDocsOptions): string {
    let message = `# 🔍 No Results Found\n\n`;
    message += `No documentation found for "${query}".\n\n`;
    
    message += `## Suggestions:\n\n`;
    message += `- Check spelling and try different keywords\n`;
    message += `- Use \`@docs list\` to see available documentation\n`;
    message += `- Try broader search terms\n`;
    message += `- Add more documentation sources with the CLI:\n`;
    message += `  \`claudecode-docs docs add <url>\`\n\n`;
    
    if (options.framework) {
      message += `- Try removing the framework filter\n`;
    }
    
    return message;
  }

  /**
   * Format document selections
   */
  private formatSelections(selections: DocumentSelection[], query: string, options: ChatDocsOptions): string {
    const format = options.format || 'markdown';
    
    if (format === 'json') {
      return JSON.stringify({ query, selections }, null, 2);
    }
    
    let output = '';
    
    if (format === 'markdown') {
      output = `# 📋 ドキュメント選択: "${query}"\n\n`;
      output += `${selections.length} 件の候補が見つかりました：\n\n`;
      
      selections.forEach((selection, index) => {
        const badge = this.getFrameworkBadge(selection.framework);
        const confidence = Math.round(selection.confidence * 100);
        
        output += `## ${index + 1}. ${selection.title} ${badge}\n\n`;
        output += `**関連度:** ${confidence}% | **フレームワーク:** ${selection.framework}\n\n`;
        output += `${selection.preview}\n\n`;
        
        if (selection.url) {
          output += `[📖 詳細を読む](${selection.url}) | `;
        }
        
        output += `\`@docs preview ${selection.documentId.substring(0, 8)}\` でプレビュー\n\n`;
        output += '---\n\n';
      });
    } else {
      output = `ドキュメント選択: "${query}" (${selections.length} 件)\n\n`;
      selections.forEach((selection, index) => {
        const confidence = Math.round(selection.confidence * 100);
        output += `${index + 1}. ${selection.title} (${selection.framework}, ${confidence}%)\n`;
        output += `   ${selection.preview}\n`;
        output += `   プレビュー: @docs preview ${selection.documentId.substring(0, 8)}\n\n`;
      });
    }
    
    return output;
  }

  /**
   * Format recommendations
   */
  private formatRecommendations(recommendations: DocumentSelection[], query: string, options: ChatDocsOptions): string {
    const format = options.format || 'markdown';
    
    if (format === 'json') {
      return JSON.stringify({ query, recommendations }, null, 2);
    }
    
    let output = '';
    
    if (format === 'markdown') {
      output = `# 💡 おすすめドキュメント\n\n`;
      if (query) {
        output += `"${query}" に関連するおすすめ：\n\n`;
      }
      
      recommendations.forEach((rec, index) => {
        const badge = this.getFrameworkBadge(rec.framework);
        const confidence = Math.round(rec.confidence * 100);
        
        output += `## ${index + 1}. ${rec.title} ${badge}\n\n`;
        output += `**推奨度:** ${confidence}%\n\n`;
        output += `${rec.preview}\n\n`;
        
        if (rec.url) {
          output += `[📖 詳細を読む](${rec.url})\n\n`;
        }
        
        if (index < recommendations.length - 1) {
          output += '---\n\n';
        }
      });
    } else {
      output = `おすすめドキュメント (${recommendations.length} 件):\n\n`;
      recommendations.forEach((rec, index) => {
        const confidence = Math.round(rec.confidence * 100);
        output += `${index + 1}. ${rec.title} (${rec.framework}, 推奨度: ${confidence}%)\n`;
        output += `   ${rec.preview}\n\n`;
      });
    }
    
    return output;
  }

  /**
   * Format no recommendations message
   */
  private formatNoRecommendations(query: string, options: ChatDocsOptions): string {
    const format = options.format || 'markdown';
    
    if (format === 'markdown') {
      return `# 💡 おすすめなし\n\n` +
             `"${query}" に関するおすすめドキュメントが見つかりませんでした。\n\n` +
             `## 提案\n\n` +
             `- \`@docs list\` で利用可能なドキュメントを確認\n` +
             `- より広範囲な検索用語を使用\n` +
             `- \`@docs search ${query}\` で検索を試す\n`;
    }
    
    return `"${query}" に関するおすすめドキュメントが見つかりませんでした。`;
  }

  /**
   * Get framework badge emoji
   */
  private getFrameworkBadge(framework: string): string {
    const badges: Record<string, string> = {
      'react': '⚛️',
      'vue': '💚',
      'angular': '🅰️',
      'svelte': '🔥',
      'nextjs': '▲',
      'nuxt': '💚',
      'typescript': '🔷',
      'nodejs': '💚',
      'javascript': '💛'
    };
    
    return badges[framework.toLowerCase()] || '📦';
  }

  /**
   * Format error message
   */
  private formatError(error: string): string {
    return `# ❌ Error\n\n${error}\n\nUse \`@docs help\` for usage information.`;
  }
}

// Export singleton instance
let chatDocsHandler: ChatDocsHandler | null = null;

export function getChatDocsHandler(): ChatDocsHandler {
  if (!chatDocsHandler) {
    chatDocsHandler = new ChatDocsHandler();
  }
  return chatDocsHandler;
}