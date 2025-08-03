// Configuration management system

import { join } from 'path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { DocsSettings } from '../types';
import { validateDocsSettings } from '../utils/validation';

export class ConfigManager {
  private configDir: string;
  private configPath: string;
  private settings: DocsSettings | null = null;

  constructor(configDir?: string) {
    this.configDir = configDir || join(homedir(), '.claudecode');
    this.configPath = join(this.configDir, 'docs-config.json');
    
    // Ensure config directory exists
    if (!existsSync(this.configDir)) {
      mkdirSync(this.configDir, { recursive: true });
    }
  }

  async getSettings(): Promise<DocsSettings> {
    if (this.settings) {
      return this.settings;
    }

    if (existsSync(this.configPath)) {
      try {
        const configData = readFileSync(this.configPath, 'utf-8');
        const settings = JSON.parse(configData) as DocsSettings;
        
        // Validate loaded settings
        validateDocsSettings(settings);
        
        this.settings = settings;
        return settings;
      } catch (error) {
        console.warn(`Failed to load config from ${this.configPath}:`, error);
        // Fall back to default settings
      }
    }

    // Create default settings
    this.settings = this.getDefaultSettings();
    await this.saveSettings();
    return this.settings;
  }

  async updateSettings(updates: Partial<DocsSettings>): Promise<void> {
    const currentSettings = await this.getSettings();
    const newSettings = { ...currentSettings, ...updates };
    
    // Validate new settings
    validateDocsSettings(newSettings);
    
    this.settings = newSettings;
    await this.saveSettings();
  }

  async resetSettings(): Promise<void> {
    this.settings = this.getDefaultSettings();
    await this.saveSettings();
  }

  private async saveSettings(): Promise<void> {
    if (!this.settings) {
      throw new Error('No settings to save');
    }

    try {
      const configData = JSON.stringify(this.settings, null, 2);
      writeFileSync(this.configPath, configData, 'utf-8');
    } catch (error) {
      throw new Error(`Failed to save config to ${this.configPath}: ${error}`);
    }
  }

  private getDefaultSettings(): DocsSettings {
    return {
      // Local settings
      cacheDirectory: join(this.configDir, 'cache'),
      maxCacheSize: 1000, // MB
      defaultLanguage: 'en',
      
      // Search settings
      searchResultLimit: 20,
      enableSemanticSearch: false, // Disabled by default until Claude API key is set
      
      // Crawling settings
      crawlTimeout: 30000, // 30 seconds
      maxDepth: 3,
      respectRobotsTxt: true,
      
      // AI integration settings
      enableAIEnhancement: false
    };
  }

  validateSettings(settings: DocsSettings): boolean {
    try {
      validateDocsSettings(settings);
      return true;
    } catch {
      return false;
    }
  }

  getConfigPath(): string {
    return this.configPath;
  }

  getConfigDir(): string {
    return this.configDir;
  }

  async setCacheDirectory(path: string): Promise<void> {
    // Ensure cache directory exists
    if (!existsSync(path)) {
      mkdirSync(path, { recursive: true });
    }
    
    await this.updateSettings({ cacheDirectory: path });
  }

  async setClaudeApiKey(apiKey: string): Promise<void> {
    await this.updateSettings({ 
      claudeApiKey: apiKey,
      enableAIEnhancement: true,
      enableSemanticSearch: true
    });
  }

  async removeClaudeApiKey(): Promise<void> {
    const settings = await this.getSettings();
    const newSettings = { ...settings };
    delete (newSettings as any).claudeApiKey;
    newSettings.enableAIEnhancement = false;
    newSettings.enableSemanticSearch = false;
    
    this.settings = newSettings;
    await this.saveSettings();
  }

  async setTeamSettings(teamId: string, sharedDocsPath?: string): Promise<void> {
    const updates: Partial<DocsSettings> = { teamId };
    if (sharedDocsPath) {
      updates.sharedDocsPath = sharedDocsPath;
    }
    await this.updateSettings(updates);
  }

  async removeTeamSettings(): Promise<void> {
    const settings = await this.getSettings();
    const newSettings = { ...settings };
    delete (newSettings as any).teamId;
    delete (newSettings as any).sharedDocsPath;
    
    this.settings = newSettings;
    await this.saveSettings();
  }
}

// Singleton instance
let configManager: ConfigManager | null = null;

export function getConfigManager(configDir?: string): ConfigManager {
  if (!configManager) {
    configManager = new ConfigManager(configDir);
  }
  return configManager;
}