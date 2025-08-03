#!/usr/bin/env node

// Main CLI entry point

import { Command } from 'commander';
import chalk from 'chalk';
import { DocsCommand } from './docs.command';
import { ManagementCommand } from './management.command';
import { ConfigCommand } from './config.command';
import { getDatabaseManager } from '../models/database';

const program = new Command();

async function main(): Promise<void> {
  // Initialize database
  try {
    const dbManager = getDatabaseManager();
    await dbManager.initialize();
    await dbManager.migrate();
  } catch (error) {
    console.error(chalk.red('Failed to initialize database:'), error);
    process.exit(1);
  }

  // Setup CLI
  program
    .name('claudecode-docs')
    .description('ClaudeCode documentation integration system')
    .version('0.1.0');

  // Register commands
  const docsCommand = new DocsCommand();
  const managementCommand = new ManagementCommand();
  const configCommand = new ConfigCommand();

  // @docs command for interactive search
  program
    .command('search')
    .alias('s')
    .description('Search documentation')
    .argument('[query]', 'Search query')
    .option('-f, --framework <framework>', 'Filter by framework')
    .option('-c, --category <category>', 'Filter by category')
    .option('-l, --limit <number>', 'Limit number of results', '10')
    .action(async (query, options) => {
      try {
        await docsCommand.handleSearch(query, options);
      } catch (error) {
        console.error(chalk.red('Search failed:'), error);
        process.exit(1);
      }
    });

  // Document management commands
  const docsSubCommand = program
    .command('docs')
    .description('Manage documentation sources');

  docsSubCommand
    .command('add')
    .description('Add a new documentation source')
    .argument('<url>', 'URL of the documentation site')
    .option('-d, --depth <number>', 'Maximum crawl depth', '3')
    .option('--no-code', 'Skip code block extraction')
    .option('--external', 'Follow external links')
    .action(async (url, options) => {
      try {
        await managementCommand.addDocument(url, options);
      } catch (error) {
        console.error(chalk.red('Failed to add document:'), error);
        process.exit(1);
      }
    });

  docsSubCommand
    .command('list')
    .alias('ls')
    .description('List available documentation sources')
    .option('-f, --framework <framework>', 'Filter by framework')
    .option('-t, --type <type>', 'Filter by type (prebuilt|custom)')
    .option('--shared', 'Show only shared documents')
    .action(async (options) => {
      try {
        await managementCommand.listDocuments(options);
      } catch (error) {
        console.error(chalk.red('Failed to list documents:'), error);
        process.exit(1);
      }
    });

  docsSubCommand
    .command('remove')
    .alias('rm')
    .description('Remove a documentation source')
    .argument('<id>', 'Document ID to remove')
    .action(async (id) => {
      try {
        await managementCommand.removeDocument(id);
      } catch (error) {
        console.error(chalk.red('Failed to remove document:'), error);
        process.exit(1);
      }
    });

  docsSubCommand
    .command('refresh')
    .description('Refresh a documentation source')
    .argument('<id>', 'Document ID to refresh')
    .action(async (id) => {
      try {
        await managementCommand.refreshDocument(id);
      } catch (error) {
        console.error(chalk.red('Failed to refresh document:'), error);
        process.exit(1);
      }
    });

  docsSubCommand
    .command('install')
    .description('Install prebuilt documentation')
    .argument('[frameworks...]', 'Frameworks to install')
    .option('-a, --all', 'Install all popular frameworks')
    .action(async (frameworks, options) => {
      try {
        await managementCommand.installPrebuiltDocs(frameworks, options);
      } catch (error) {
        console.error(chalk.red('Failed to install documents:'), error);
        process.exit(1);
      }
    });

  // Configuration commands
  const configSubCommand = program
    .command('config')
    .description('Manage configuration settings');

  configSubCommand
    .command('show')
    .description('Show current configuration')
    .action(async () => {
      try {
        await configCommand.showConfig();
      } catch (error) {
        console.error(chalk.red('Failed to show config:'), error);
        process.exit(1);
      }
    });

  configSubCommand
    .command('set')
    .description('Set configuration value')
    .argument('<key>', 'Configuration key')
    .argument('<value>', 'Configuration value')
    .action(async (key, value) => {
      try {
        await configCommand.setConfig(key, value);
      } catch (error) {
        console.error(chalk.red('Failed to set config:'), error);
        process.exit(1);
      }
    });

  configSubCommand
    .command('reset')
    .description('Reset configuration to defaults')
    .option('-y, --yes', 'Skip confirmation')
    .action(async (options) => {
      try {
        await configCommand.resetConfig(options);
      } catch (error) {
        console.error(chalk.red('Failed to reset config:'), error);
        process.exit(1);
      }
    });

  // Status and info commands
  program
    .command('status')
    .description('Show system status and statistics')
    .action(async () => {
      try {
        await managementCommand.showStatus();
      } catch (error) {
        console.error(chalk.red('Failed to show status:'), error);
        process.exit(1);
      }
    });

  program
    .command('init')
    .description('Initialize claudecode-docs with popular frameworks')
    .action(async () => {
      try {
        await managementCommand.initializeSystem();
      } catch (error) {
        console.error(chalk.red('Failed to initialize system:'), error);
        process.exit(1);
      }
    });

  // Parse arguments
  await program.parseAsync(process.argv);
}

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error(chalk.red('Uncaught exception:'), error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error(chalk.red('Unhandled rejection:'), reason);
  process.exit(1);
});

// Run main function
main().catch((error) => {
  console.error(chalk.red('Application error:'), error);
  process.exit(1);
});