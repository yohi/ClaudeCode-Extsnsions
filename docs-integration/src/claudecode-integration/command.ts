// ClaudeCode custom command integration for "claude docs" command

import { getChatDocsHandler, ChatDocsOptions } from '../cli/chat-integration';
import { getChatConfigManager } from '../chat/config';
import { getDatabaseManager } from '../models/database';

export interface ClaudeCodeCommandContext {
  args: string[];
  flags: Record<string, string | boolean>;
  options: Record<string, any>;
}

export interface ClaudeCodeCommandResult {
  success: boolean;
  output?: string;
  error?: string;
}

export class ClaudeDocsCommand {
  private docsHandler = getChatDocsHandler();
  private configManager = getChatConfigManager();
  private initialized = false;

  /**
   * Initialize the docs system
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      const dbManager = getDatabaseManager();
      await dbManager.initialize();
      await dbManager.migrate();
      await this.configManager.loadConfig();
      this.initialized = true;
    } catch (error) {
      throw new Error(`Failed to initialize docs system: ${error}`);
    }
  }

  /**
   * Main command handler for "claude docs" command
   */
  async execute(context: ClaudeCodeCommandContext): Promise<ClaudeCodeCommandResult> {
    try {
      await this.initialize();

      const { args, flags } = context;
      
      // Convert args to input string
      const input = args.join(' ');
      
      // Convert ClaudeCode flags to ChatDocsOptions
      const options = this.convertFlags(flags);

      // Handle the command
      const output = await this.docsHandler.handleDocsCommand(input, options);

      return {
        success: true,
        output
      };

    } catch (error) {
      return {
        success: false,
        error: `docs command error: ${error}`
      };
    }
  }

  /**
   * Convert ClaudeCode flags to ChatDocsOptions
   */
  private convertFlags(flags: Record<string, string | boolean>): ChatDocsOptions {
    const options: ChatDocsOptions = {};

    // Format flags
    if (flags.format && typeof flags.format === 'string') {
      if (['markdown', 'plain', 'json'].includes(flags.format)) {
        options.format = flags.format as 'markdown' | 'plain' | 'json';
      }
    }

    // Framework filter
    if (flags.framework && typeof flags.framework === 'string') {
      options.framework = flags.framework;
    }

    // Category filter
    if (flags.category && typeof flags.category === 'string') {
      options.category = flags.category;
    }

    // Limit results
    if (flags.limit && typeof flags.limit === 'string') {
      const limit = parseInt(flags.limit);
      if (!isNaN(limit) && limit > 0) {
        options.limit = limit;
      }
    }

    // Show sources
    if (flags.sources !== undefined) {
      options.showSources = Boolean(flags.sources);
    }

    // Preview length
    if (flags['preview-length'] && typeof flags['preview-length'] === 'string') {
      const length = parseInt(flags['preview-length']);
      if (!isNaN(length) && length > 0) {
        options.previewLength = length;
      }
    }

    // Enable/disable preview
    if (flags.preview !== undefined) {
      options.showPreview = Boolean(flags.preview);
    }

    // Interactive mode
    if (flags.interactive !== undefined) {
      options.interactive = Boolean(flags.interactive);
    }

    return options;
  }

  /**
   * Get command help information
   */
  getHelp(): string {
    return `# Claude Docs Command

## Usage
\`claude docs <command> [args] [flags]\`

## Commands
- \`claude docs <query>\` - Search documentation
- \`claude docs add <name> <url>\` - Add new document source
- \`claude docs list [framework]\` - List available documents
- \`claude docs preview <id>\` - Preview document
- \`claude docs select <query>\` - Interactive selection
- \`claude docs recommend [query]\` - Get recommendations
- \`claude docs config [subcommand]\` - Manage configuration
- \`claude docs status\` - Show system status
- \`claude docs help\` - Show help

## Flags
- \`--format <format>\` - Output format (markdown, plain, json)
- \`--framework <name>\` - Filter by framework
- \`--category <name>\` - Filter by category
- \`--limit <number>\` - Maximum results
- \`--sources / --no-sources\` - Show/hide sources
- \`--preview / --no-preview\` - Enable/disable preview
- \`--preview-length <number>\` - Preview text length
- \`--interactive\` - Interactive mode

## Examples
\`claude docs react hooks\`
\`claude docs add vue-docs https://vuejs.org\`
\`claude docs list --framework react\`
\`claude docs config set maxResults 10\`
\`claude docs select vue composition --format plain\`
\`claude docs recommend typescript --limit 3\``;
  }

  /**
   * Get command completion suggestions
   */
  getCompletions(partial: string): string[] {
    const commands = [
      'add', 'list', 'preview', 'select', 'recommend', 
      'config', 'status', 'help'
    ];

    const frameworks = [
      'react', 'vue', 'angular', 'svelte', 'nextjs', 
      'nuxt', 'typescript', 'nodejs', 'express'
    ];

    const configSubcommands = [
      'config show', 'config set', 'config get', 
      'config reset', 'config help'
    ];

    const allSuggestions = [
      ...commands,
      ...frameworks,
      ...configSubcommands
    ];

    if (!partial) {
      return allSuggestions;
    }

    return allSuggestions.filter(suggestion => 
      suggestion.toLowerCase().startsWith(partial.toLowerCase())
    );
  }
}

// Export singleton instance
let claudeDocsCommand: ClaudeDocsCommand | null = null;

export function getClaudeDocsCommand(): ClaudeDocsCommand {
  if (!claudeDocsCommand) {
    claudeDocsCommand = new ClaudeDocsCommand();
  }
  return claudeDocsCommand;
}

// ClaudeCode command registration function
export async function registerClaudeDocsCommand() {
  const command = getClaudeDocsCommand();

  // Register with ClaudeCode's command system
  // This would be the actual registration with ClaudeCode
  // The exact API depends on ClaudeCode's plugin system
  
  return {
    name: 'docs',
    description: 'Access and search technical documentation',
    usage: 'claude docs <command> [args] [flags]',
    
    async execute(context: ClaudeCodeCommandContext): Promise<ClaudeCodeCommandResult> {
      return await command.execute(context);
    },

    getHelp(): string {
      return command.getHelp();
    },

    getCompletions(partial: string): string[] {
      return command.getCompletions(partial);
    }
  };
}