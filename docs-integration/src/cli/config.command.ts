// Configuration management commands

import chalk from 'chalk';
import inquirer from 'inquirer';
import { getConfigManager } from '../config/settings';
import { DocsSettings } from '../types';

export class ConfigCommand {
  private configManager = getConfigManager();

  async showConfig(): Promise<void> {
    try {
      const settings = await this.configManager.getSettings();
      
      console.log(chalk.cyan('Current Configuration:'));
      console.log('');
      
      console.log(chalk.white('Local Settings:'));
      console.log(`  Cache Directory: ${settings.cacheDirectory}`);
      console.log(`  Max Cache Size: ${settings.maxCacheSize} MB`);
      console.log(`  Default Language: ${settings.defaultLanguage}`);
      console.log('');
      
      console.log(chalk.white('Search Settings:'));
      console.log(`  Result Limit: ${settings.searchResultLimit}`);
      console.log(`  Semantic Search: ${settings.enableSemanticSearch ? 'Enabled' : 'Disabled'}`);
      console.log('');
      
      console.log(chalk.white('Crawling Settings:'));
      console.log(`  Timeout: ${settings.crawlTimeout}ms`);
      console.log(`  Max Depth: ${settings.maxDepth}`);
      console.log(`  Respect robots.txt: ${settings.respectRobotsTxt ? 'Yes' : 'No'}`);
      console.log('');
      
      console.log(chalk.white('AI Integration:'));
      console.log(`  Claude API Key: ${settings.claudeApiKey ? 'Set' : 'Not set'}`);
      console.log(`  AI Enhancement: ${settings.enableAIEnhancement ? 'Enabled' : 'Disabled'}`);
      console.log('');
      
      if (settings.teamId || settings.sharedDocsPath) {
        console.log(chalk.white('Team Settings:'));
        if (settings.teamId) console.log(`  Team ID: ${settings.teamId}`);
        if (settings.sharedDocsPath) console.log(`  Shared Docs Path: ${settings.sharedDocsPath}`);
        console.log('');
      }
      
      console.log(chalk.gray(`Config file: ${this.configManager.getConfigPath()}`));
    } catch (error) {
      console.error(chalk.red('Failed to load configuration:'), error);
      throw error;
    }
  }

  async setConfig(key: string, value: string): Promise<void> {
    try {
      const updates: Partial<DocsSettings> = {};
      
      // Parse and validate the key/value pair
      switch (key) {
        case 'cacheDirectory':
          updates.cacheDirectory = value;
          break;
          
        case 'maxCacheSize':
          const cacheSize = parseInt(value);
          if (isNaN(cacheSize) || cacheSize <= 0) {
            throw new Error('Cache size must be a positive number');
          }
          updates.maxCacheSize = cacheSize;
          break;
          
        case 'defaultLanguage':
          updates.defaultLanguage = value;
          break;
          
        case 'searchResultLimit':
          const resultLimit = parseInt(value);
          if (isNaN(resultLimit) || resultLimit <= 0) {
            throw new Error('Search result limit must be a positive number');
          }
          updates.searchResultLimit = resultLimit;
          break;
          
        case 'enableSemanticSearch':
          updates.enableSemanticSearch = this.parseBoolean(value);
          break;
          
        case 'crawlTimeout':
          const timeout = parseInt(value);
          if (isNaN(timeout) || timeout <= 0) {
            throw new Error('Crawl timeout must be a positive number');
          }
          updates.crawlTimeout = timeout;
          break;
          
        case 'maxDepth':
          const depth = parseInt(value);
          if (isNaN(depth) || depth <= 0) {
            throw new Error('Max depth must be a positive number');
          }
          updates.maxDepth = depth;
          break;
          
        case 'respectRobotsTxt':
          updates.respectRobotsTxt = this.parseBoolean(value);
          break;
          
        case 'claudeApiKey':
          updates.claudeApiKey = value;
          // Auto-enable AI features when API key is set
          if (value && value.trim()) {
            updates.enableAIEnhancement = true;
            updates.enableSemanticSearch = true;
          }
          break;
          
        case 'enableAIEnhancement':
          updates.enableAIEnhancement = this.parseBoolean(value);
          break;
          
        case 'teamId':
          updates.teamId = value ? value : undefined;
          break;
          
        case 'sharedDocsPath':
          updates.sharedDocsPath = value ? value : undefined;
          break;
          
        default:
          throw new Error(`Unknown configuration key: ${key}`);
      }
      
      await this.configManager.updateSettings(updates);
      
      console.log(chalk.green(`✓ Updated ${key} = ${value}`));
      
      // Show relevant advice
      if (key === 'claudeApiKey' && value) {
        console.log(chalk.gray('AI enhancement and semantic search have been automatically enabled.'));
      }
      
    } catch (error) {
      console.error(chalk.red('Failed to set configuration:'), error);
      throw error;
    }
  }

  async resetConfig(options: any = {}): Promise<void> {
    if (!options.yes) {
      const { confirmed } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirmed',
          message: 'Are you sure you want to reset all settings to defaults?',
          default: false
        }
      ]);

      if (!confirmed) {
        console.log(chalk.yellow('Reset cancelled.'));
        return;
      }
    }

    try {
      await this.configManager.resetSettings();
      console.log(chalk.green('✓ Configuration reset to defaults'));
      
      console.log(chalk.gray('\nTo reconfigure, use:'));
      console.log(chalk.white('  claudecode-docs config set <key> <value>'));
      console.log(chalk.white('  claudecode-docs config show'));
    } catch (error) {
      console.error(chalk.red('Failed to reset configuration:'), error);
      throw error;
    }
  }

  async interactiveConfig(): Promise<void> {
    console.log(chalk.cyan('Interactive Configuration Setup\n'));
    
    const currentSettings = await this.configManager.getSettings();
    
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'cacheDirectory',
        message: 'Cache directory:',
        default: currentSettings.cacheDirectory
      },
      {
        type: 'number',
        name: 'maxCacheSize',
        message: 'Maximum cache size (MB):',
        default: currentSettings.maxCacheSize,
        validate: (value) => value > 0 || 'Must be a positive number'
      },
      {
        type: 'list',
        name: 'defaultLanguage',
        message: 'Default language:',
        choices: ['en', 'ja', 'es', 'fr', 'de', 'zh'],
        default: currentSettings.defaultLanguage
      },
      {
        type: 'number',
        name: 'searchResultLimit',
        message: 'Search result limit:',
        default: currentSettings.searchResultLimit,
        validate: (value) => value > 0 || 'Must be a positive number'
      },
      {
        type: 'number',
        name: 'crawlTimeout',
        message: 'Crawl timeout (milliseconds):',
        default: currentSettings.crawlTimeout,
        validate: (value) => value > 0 || 'Must be a positive number'
      },
      {
        type: 'number',
        name: 'maxDepth',
        message: 'Maximum crawl depth:',
        default: currentSettings.maxDepth,
        validate: (value) => value > 0 || 'Must be a positive number'
      },
      {
        type: 'confirm',
        name: 'respectRobotsTxt',
        message: 'Respect robots.txt files?',
        default: currentSettings.respectRobotsTxt
      },
      {
        type: 'password',
        name: 'claudeApiKey',
        message: 'Claude API key (optional):',
        mask: '*'
      },
      {
        type: 'input',
        name: 'teamId',
        message: 'Team ID (optional):',
        default: currentSettings.teamId
      }
    ]);

    // Apply settings
    const updates: Partial<DocsSettings> = {
      cacheDirectory: answers.cacheDirectory,
      maxCacheSize: answers.maxCacheSize,
      defaultLanguage: answers.defaultLanguage,
      searchResultLimit: answers.searchResultLimit,
      crawlTimeout: answers.crawlTimeout,
      maxDepth: answers.maxDepth,
      respectRobotsTxt: answers.respectRobotsTxt,
      teamId: answers.teamId || undefined
    };

    if (answers.claudeApiKey) {
      updates.claudeApiKey = answers.claudeApiKey;
      updates.enableAIEnhancement = true;
      updates.enableSemanticSearch = true;
    }

    await this.configManager.updateSettings(updates);
    
    console.log(chalk.green('\n✓ Configuration updated successfully!'));
  }

  private parseBoolean(value: string): boolean {
    const lowerValue = value.toLowerCase();
    return lowerValue === 'true' || lowerValue === '1' || lowerValue === 'yes' || lowerValue === 'on';
  }
}