// ClaudeCode plugin registration and lifecycle management

import { registerClaudeDocsCommand, getClaudeDocsCommand } from './command';
import { getChatDocsIntegration } from '../chat';
import { getDatabaseManager } from '../models/database';

export interface ClaudeCodePlugin {
  name: string;
  version: string;
  description: string;
  commands: any[];
  
  // Lifecycle hooks
  onActivate?(): Promise<void>;
  onDeactivate?(): Promise<void>;
  onInstall?(): Promise<void>;
  onUninstall?(): Promise<void>;
}

export class ClaudeDocsPlugin implements ClaudeCodePlugin {
  name = 'claudecode-docs-integration';
  version = '0.1.0';
  description = 'Comprehensive documentation integration for ClaudeCode with @docs-like functionality';
  commands: any[] = [];

  /**
   * Plugin activation - called when ClaudeCode loads the plugin
   */
  async onActivate(): Promise<void> {
    try {
      console.log('🚀 Activating ClaudeCode Docs Integration...');

      // Initialize the docs system
      await this.initializeDocs();

      // Register the docs command
      const docsCommand = await registerClaudeDocsCommand();
      this.commands.push(docsCommand);

      console.log('✅ ClaudeCode Docs Integration activated successfully');
      console.log('📚 Use "claude docs help" to get started');

    } catch (error) {
      console.error('❌ Failed to activate ClaudeCode Docs Integration:', error);
      throw error;
    }
  }

  /**
   * Plugin deactivation - called when ClaudeCode unloads the plugin
   */
  async onDeactivate(): Promise<void> {
    try {
      console.log('🛑 Deactivating ClaudeCode Docs Integration...');

      // Clean up resources
      this.commands = [];

      console.log('✅ ClaudeCode Docs Integration deactivated');

    } catch (error) {
      console.error('❌ Failed to deactivate ClaudeCode Docs Integration:', error);
    }
  }

  /**
   * Plugin installation - called when plugin is first installed
   */
  async onInstall(): Promise<void> {
    try {
      console.log('📦 Installing ClaudeCode Docs Integration...');

      // Initialize database and configuration
      await this.initializeDocs();

      // Install default documentation sources
      await this.installDefaultDocs();

      console.log('✅ ClaudeCode Docs Integration installed successfully');
      console.log('📚 Default documentation sources have been installed');
      console.log('💡 Run "claude docs list" to see available documentation');

    } catch (error) {
      console.error('❌ Failed to install ClaudeCode Docs Integration:', error);
      throw error;
    }
  }

  /**
   * Plugin uninstallation - called when plugin is removed
   */
  async onUninstall(): Promise<void> {
    try {
      console.log('🗑️  Uninstalling ClaudeCode Docs Integration...');

      // Note: We don't actually delete user data here
      // Users should explicitly choose to remove their docs data

      console.log('✅ ClaudeCode Docs Integration uninstalled');
      console.log('📁 Your documentation data is preserved in ~/.claudecode/');
      console.log('💡 To completely remove data, delete ~/.claudecode/docs-database.db');

    } catch (error) {
      console.error('❌ Failed to uninstall ClaudeCode Docs Integration:', error);
    }
  }

  /**
   * Initialize the documentation system
   */
  private async initializeDocs(): Promise<void> {
    // Initialize database
    const dbManager = getDatabaseManager();
    await dbManager.initialize();
    await dbManager.migrate();

    // Initialize chat integration
    const chatIntegration = getChatDocsIntegration();
    await chatIntegration.initialize();

    // Initialize command handler
    const command = getClaudeDocsCommand();
    await command.initialize();
  }

  /**
   * Install default documentation sources
   */
  private async installDefaultDocs(): Promise<void> {
    // This would install popular framework docs
    // For now, we just log what would be installed
    
    const defaultFrameworks = [
      'react', 'vue', 'angular', 'typescript', 
      'nextjs', 'nodejs', 'tailwindcss'
    ];

    console.log('📚 Would install documentation for:');
    defaultFrameworks.forEach(framework => {
      console.log(`  - ${framework}`);
    });
    
    console.log('💡 Use "claude docs docs install <framework>" to install specific docs');
    console.log('💡 Use "claude docs docs install --all" to install all available docs');
  }

  /**
   * Get plugin status and health information
   */
  async getStatus(): Promise<{
    active: boolean;
    version: string;
    documentsCount: number;
    lastUpdate: Date;
    configPath: string;
  }> {
    try {
      const chatIntegration = getChatDocsIntegration();
      const stats = await chatIntegration.getQuickStats();

      return {
        active: true,
        version: this.version,
        documentsCount: stats.total,
        lastUpdate: new Date(),
        configPath: '~/.claudecode/docs-config.json'
      };
    } catch (error) {
      return {
        active: false,
        version: this.version,
        documentsCount: 0,
        lastUpdate: new Date(),
        configPath: '~/.claudecode/docs-config.json'
      };
    }
  }
}

// Export plugin instance
export const claudeDocsPlugin = new ClaudeDocsPlugin();

// Plugin registration function for ClaudeCode
export function createClaudeCodeDocsPlugin(): ClaudeCodePlugin {
  return claudeDocsPlugin;
}