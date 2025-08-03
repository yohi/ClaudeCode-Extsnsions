// Configuration management for @docs chat integration

import { getConfigManager } from '../config/settings';
import { DocsSettings } from '../types';

export interface ChatDocsConfig {
  // Display preferences
  defaultFormat: 'markdown' | 'plain' | 'json';
  defaultPreviewLength: number;
  showSources: boolean;
  showCodeExamples: boolean;
  maxResults: number;
  
  // Search behavior
  enablePreview: boolean;
  highlightQuery: boolean;
  includeMetadata: boolean;
  enableRecommendations: boolean;
  
  // Session management
  maxSessionHistory: number;
  sessionTimeout: number; // minutes
  autoSaveSession: boolean;
  
  // Performance
  cacheResults: boolean;
  cacheTTL: number; // minutes
  maxConcurrentRequests: number;
  
  // UI preferences
  useEmojis: boolean;
  language: 'ja' | 'en';
  compactMode: boolean;
}

export const DEFAULT_CHAT_CONFIG: ChatDocsConfig = {
  // Display preferences
  defaultFormat: 'markdown',
  defaultPreviewLength: 200,
  showSources: true,
  showCodeExamples: true,
  maxResults: 5,
  
  // Search behavior
  enablePreview: true,
  highlightQuery: true,
  includeMetadata: false,
  enableRecommendations: true,
  
  // Session management
  maxSessionHistory: 50,
  sessionTimeout: 60,
  autoSaveSession: true,
  
  // Performance
  cacheResults: true,
  cacheTTL: 30,
  maxConcurrentRequests: 3,
  
  // UI preferences
  useEmojis: true,
  language: 'ja',
  compactMode: false
};

export class ChatDocsConfigManager {
  private configManager = getConfigManager();
  private chatConfig: ChatDocsConfig;

  constructor() {
    this.chatConfig = { ...DEFAULT_CHAT_CONFIG };
    this.loadConfig();
  }

  /**
   * Load configuration from storage
   */
  async loadConfig(): Promise<void> {
    try {
      const settings = await this.configManager.getSettings();
      
      // Map global settings to chat config
      this.chatConfig = {
        ...this.chatConfig,
        defaultFormat: 'markdown', // Always use markdown for chat
        defaultPreviewLength: 200,
        showSources: true,
        maxResults: settings.searchResultLimit || 5,
        language: settings.defaultLanguage === 'ja' ? 'ja' : 'en',
        cacheResults: true,
        cacheTTL: 30
      };
    } catch (error) {
      console.warn('Failed to load chat config, using defaults:', error);
    }
  }

  /**
   * Save configuration to storage
   */
  async saveConfig(): Promise<void> {
    try {
      // Update relevant global settings
      const currentSettings = await this.configManager.getSettings();
      const updatedSettings: Partial<DocsSettings> = {
        ...currentSettings,
        searchResultLimit: this.chatConfig.maxResults,
        defaultLanguage: this.chatConfig.language
      };
      
      await this.configManager.updateSettings(updatedSettings);
    } catch (error) {
      console.error('Failed to save chat config:', error);
    }
  }

  /**
   * Get current configuration
   */
  getConfig(): ChatDocsConfig {
    return { ...this.chatConfig };
  }

  /**
   * Update configuration
   */
  async updateConfig(updates: Partial<ChatDocsConfig>): Promise<void> {
    this.chatConfig = { ...this.chatConfig, ...updates };
    await this.saveConfig();
  }

  /**
   * Reset to default configuration
   */
  async resetConfig(): Promise<void> {
    this.chatConfig = { ...DEFAULT_CHAT_CONFIG };
    await this.saveConfig();
  }

  /**
   * Get configuration for specific setting
   */
  getSetting<K extends keyof ChatDocsConfig>(key: K): ChatDocsConfig[K] {
    return this.chatConfig[key];
  }

  /**
   * Set specific configuration value
   */
  async setSetting<K extends keyof ChatDocsConfig>(key: K, value: ChatDocsConfig[K]): Promise<void> {
    this.chatConfig[key] = value;
    await this.saveConfig();
  }

  /**
   * Get display preferences for formatters
   */
  getDisplayPreferences() {
    return {
      format: this.chatConfig.defaultFormat,
      maxSnippetLength: this.chatConfig.defaultPreviewLength,
      showSources: this.chatConfig.showSources,
      showCodeExamples: this.chatConfig.showCodeExamples,
      highlightQuery: this.chatConfig.highlightQuery,
      maxResults: this.chatConfig.maxResults,
      includeMetadata: this.chatConfig.includeMetadata,
      showRelevanceScore: false
    };
  }

  /**
   * Get search preferences
   */
  getSearchPreferences() {
    return {
      enablePreview: this.chatConfig.enablePreview,
      previewLength: this.chatConfig.defaultPreviewLength,
      maxResults: this.chatConfig.maxResults,
      enableRecommendations: this.chatConfig.enableRecommendations
    };
  }

  /**
   * Get session preferences
   */
  getSessionPreferences() {
    return {
      maxHistory: this.chatConfig.maxSessionHistory,
      timeout: this.chatConfig.sessionTimeout,
      autoSave: this.chatConfig.autoSaveSession
    };
  }

  /**
   * Validate configuration values
   */
  validateConfig(config: Partial<ChatDocsConfig>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (config.defaultPreviewLength !== undefined) {
      if (config.defaultPreviewLength < 50 || config.defaultPreviewLength > 1000) {
        errors.push('Preview length must be between 50 and 1000 characters');
      }
    }

    if (config.maxResults !== undefined) {
      if (config.maxResults < 1 || config.maxResults > 20) {
        errors.push('Max results must be between 1 and 20');
      }
    }

    if (config.sessionTimeout !== undefined) {
      if (config.sessionTimeout < 5 || config.sessionTimeout > 480) {
        errors.push('Session timeout must be between 5 and 480 minutes');
      }
    }

    if (config.cacheTTL !== undefined) {
      if (config.cacheTTL < 1 || config.cacheTTL > 1440) {
        errors.push('Cache TTL must be between 1 and 1440 minutes');
      }
    }

    if (config.maxConcurrentRequests !== undefined) {
      if (config.maxConcurrentRequests < 1 || config.maxConcurrentRequests > 10) {
        errors.push('Max concurrent requests must be between 1 and 10');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Get configuration as formatted string
   */
  getConfigSummary(): string {
    const config = this.getConfig();
    
    return `## 📋 @docs 設定

### 表示設定
- **フォーマット**: ${config.defaultFormat}
- **プレビュー長**: ${config.defaultPreviewLength} 文字
- **ソース表示**: ${config.showSources ? '有効' : '無効'}
- **コード例表示**: ${config.showCodeExamples ? '有効' : '無効'}
- **最大結果数**: ${config.maxResults}

### 検索設定
- **プレビュー機能**: ${config.enablePreview ? '有効' : '無効'}
- **クエリハイライト**: ${config.highlightQuery ? '有効' : '無効'}
- **メタデータ表示**: ${config.includeMetadata ? '有効' : '無効'}
- **おすすめ機能**: ${config.enableRecommendations ? '有効' : '無効'}

### セッション設定
- **履歴最大数**: ${config.maxSessionHistory}
- **タイムアウト**: ${config.sessionTimeout} 分
- **自動保存**: ${config.autoSaveSession ? '有効' : '無効'}

### パフォーマンス設定
- **結果キャッシュ**: ${config.cacheResults ? '有効' : '無効'}
- **キャッシュTTL**: ${config.cacheTTL} 分
- **最大同時リクエスト**: ${config.maxConcurrentRequests}

### UI設定
- **絵文字使用**: ${config.useEmojis ? '有効' : '無効'}
- **言語**: ${config.language === 'ja' ? '日本語' : '英語'}
- **コンパクトモード**: ${config.compactMode ? '有効' : '無効'}`;
  }

  /**
   * Get available configuration options
   */
  getConfigOptions() {
    return {
      format: ['markdown', 'plain', 'json'],
      language: ['ja', 'en'],
      previewLength: { min: 50, max: 1000, default: 200 },
      maxResults: { min: 1, max: 20, default: 5 },
      sessionTimeout: { min: 5, max: 480, default: 60 },
      cacheTTL: { min: 1, max: 1440, default: 30 }
    };
  }
}

// Export singleton instance
let chatConfigManager: ChatDocsConfigManager | null = null;

export function getChatConfigManager(): ChatDocsConfigManager {
  if (!chatConfigManager) {
    chatConfigManager = new ChatDocsConfigManager();
  }
  return chatConfigManager;
}