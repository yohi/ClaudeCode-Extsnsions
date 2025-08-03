// Document management commands

import chalk from 'chalk';
import inquirer from 'inquirer';
import ora from 'ora';
import { DocumentService } from '../services/document.service';
import { 
  DocumentFilter,
  CrawlOptions,
  DocsSettings
} from '../types';
import { ManagementCommands } from '../types/services';
import { PREBUILT_DOCS, POPULAR_FRAMEWORKS, FRAMEWORK_CATEGORIES } from '../config/defaults';

export class ManagementCommand implements ManagementCommands {
  private documentService: DocumentService;

  constructor() {
    this.documentService = new DocumentService();
  }

  async addDocument(url: string, options: any = {}): Promise<void> {
    // Validate URL
    const validation = await this.documentService.validateDocumentUrl(url);
    if (!validation.valid) {
      throw new Error(`Invalid URL: ${validation.error}`);
    }

    // Build crawl options
    const crawlOptions: CrawlOptions = {
      maxDepth: parseInt(options.depth) || 3,
      includePatterns: [],
      excludePatterns: [],
      followExternalLinks: options.external || false,
      extractCodeBlocks: !options.noCode,
      respectRobotsTxt: true
    };

    const spinner = ora('Adding document...').start();

    try {
      const document = await this.documentService.addDocument({
        name: url.split('/').pop() || 'Unnamed Document',
        url,
        options: crawlOptions
      });

      spinner.succeed(`Document added successfully: ${document.title}`);
      
      console.log(chalk.green(`ID: ${document.id}`));
      console.log(chalk.gray(`Framework: ${document.framework}`));
      console.log(chalk.gray(`Pages: ${document.metadata.pageCount}`));
      console.log(chalk.gray(`Size: ${(document.metadata.size / 1024).toFixed(1)} KB`));
    } catch (error) {
      spinner.fail(`Failed to add document: ${error}`);
      throw error;
    }
  }

  async listDocuments(options: any = {}): Promise<void> {
    const filter: DocumentFilter = {};
    
    if (options.framework) {
      filter.framework = options.framework;
    }
    
    if (options.type) {
      filter.type = options.type;
    }
    
    if (options.shared) {
      filter.teamShared = true;
    }

    const documents = await this.documentService.listDocuments(filter);

    if (documents.length === 0) {
      console.log(chalk.yellow('No documents found.'));
      return;
    }

    console.log(chalk.green(`\nFound ${documents.length} documents:\n`));

    // Group by framework
    const grouped = documents.reduce((acc, doc) => {
      if (!acc[doc.framework]) {
        acc[doc.framework] = [];
      }
      acc[doc.framework].push(doc);
      return acc;
    }, {} as Record<string, typeof documents>);

    for (const [framework, docs] of Object.entries(grouped)) {
      console.log(chalk.cyan(`${framework.toUpperCase()}:`));
      
      for (const doc of docs) {
        const typeIcon = doc.type === 'prebuilt' ? '📦' : '📄';
        const lastUpdated = doc.lastUpdated.toLocaleDateString();
        
        console.log(
          `  ${typeIcon} ${chalk.white(doc.title)} ` +
          chalk.gray(`(${doc.id.substring(0, 8)}...)`) +
          chalk.gray(` - ${doc.pageCount} pages, updated ${lastUpdated}`)
        );
      }
      
      console.log('');
    }
  }

  async removeDocument(documentId: string): Promise<void> {
    // Get document info first
    try {
      const document = await this.documentService.getDocument(documentId);
      
      const { confirmed } = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirmed',
          message: `Are you sure you want to remove "${document.title}"?`,
          default: false
        }
      ]);

      if (!confirmed) {
        console.log(chalk.yellow('Operation cancelled.'));
        return;
      }

      const spinner = ora('Removing document...').start();

      await this.documentService.deleteDocument(documentId);
      
      spinner.succeed(`Document removed: ${document.title}`);
    } catch (error) {
      console.error(chalk.red(`Failed to remove document: ${error}`));
      throw error;
    }
  }

  async refreshDocument(documentId: string): Promise<void> {
    const spinner = ora('Refreshing document...').start();

    try {
      const document = await this.documentService.refreshDocument(documentId);
      
      spinner.succeed(`Document refreshed: ${document.title}`);
      
      console.log(chalk.gray(`Pages: ${document.metadata.pageCount}`));
      console.log(chalk.gray(`Size: ${(document.metadata.size / 1024).toFixed(1)} KB`));
      console.log(chalk.gray(`Last updated: ${document.lastUpdated.toLocaleString()}`));
    } catch (error) {
      spinner.fail(`Failed to refresh document: ${error}`);
      throw error;
    }
  }

  async installPrebuiltDocs(frameworks: string[] = [], options: any = {}): Promise<void> {
    let selectedFrameworks: string[] = [];

    if (options.all) {
      selectedFrameworks = POPULAR_FRAMEWORKS;
    } else if (frameworks.length > 0) {
      // Validate provided frameworks
      const invalidFrameworks = frameworks.filter(f => !PREBUILT_DOCS[f]);
      if (invalidFrameworks.length > 0) {
        console.error(chalk.red(`Unknown frameworks: ${invalidFrameworks.join(', ')}`));
        console.log(chalk.gray('Available frameworks:'));
        console.log(Object.keys(PREBUILT_DOCS).join(', '));
        return;
      }
      selectedFrameworks = frameworks;
    } else {
      // Interactive selection
      selectedFrameworks = await this.promptFrameworkSelection();
    }

    if (selectedFrameworks.length === 0) {
      console.log(chalk.yellow('No frameworks selected.'));
      return;
    }

    console.log(chalk.blue(`Installing documentation for: ${selectedFrameworks.join(', ')}`));

    const spinner = ora('Installing documents...').start();
    let installed = 0;
    let failed = 0;

    for (const framework of selectedFrameworks) {
      try {
        spinner.text = `Installing ${framework}...`;
        
        const source = PREBUILT_DOCS[framework];
        const document = await this.documentService.addDocument(source);
        
        installed++;
        console.log(chalk.green(`✓ Installed ${framework}: ${document.title}`));
      } catch (error) {
        failed++;
        console.error(chalk.red(`✗ Failed to install ${framework}: ${error}`));
      }
    }

    if (failed === 0) {
      spinner.succeed(`Successfully installed ${installed} documentation sources`);
    } else {
      spinner.warn(`Installed ${installed} sources, ${failed} failed`);
    }
  }

  async showStatus(): Promise<void> {
    const spinner = ora('Loading status...').start();

    try {
      const stats = await this.documentService.getDocumentStats();
      
      spinner.succeed('System status:');
      
      console.log(chalk.cyan('DOCUMENTS'));
      console.log(`  Total: ${stats.total}`);
      console.log(`  Total size: ${(stats.totalSize / 1024 / 1024).toFixed(1)} MB`);
      
      console.log(chalk.cyan('\nBY FRAMEWORK'));
      for (const [framework, count] of Object.entries(stats.byFramework)) {
        console.log(`  ${framework}: ${count}`);
      }
      
      console.log(chalk.cyan('\nBY TYPE'));
      for (const [type, count] of Object.entries(stats.byType)) {
        console.log(`  ${type}: ${count}`);
      }
    } catch (error) {
      spinner.fail(`Failed to load status: ${error}`);
      throw error;
    }
  }

  async initializeSystem(): Promise<void> {
    console.log(chalk.blue('🚀 Initializing ClaudeCode Docs...'));
    
    const { installPopular } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'installPopular',
        message: 'Install popular framework documentation?',
        default: true
      }
    ]);

    if (installPopular) {
      await this.installPrebuiltDocs(POPULAR_FRAMEWORKS, { all: true });
    }

    console.log(chalk.green('\n✅ Initialization complete!'));
    console.log(chalk.gray('\nTry these commands:'));
    console.log(chalk.white('  claudecode-docs search "react hooks"'));
    console.log(chalk.white('  claudecode-docs docs list'));
    console.log(chalk.white('  claudecode-docs docs add <url>'));
  }

  async updateDocument(documentId: string): Promise<void> {
    await this.refreshDocument(documentId);
  }

  async configureSettings(_settings: DocsSettings): Promise<void> {
    // This is handled by ConfigCommand
    throw new Error('Use config command for settings management');
  }

  private async promptFrameworkSelection(): Promise<string[]> {
    // Show categorized frameworks
    console.log(chalk.cyan('\nAvailable framework documentation:\n'));
    
    for (const [category, frameworks] of Object.entries(FRAMEWORK_CATEGORIES)) {
      console.log(chalk.white(category));
      for (const framework of frameworks) {
        const source = PREBUILT_DOCS[framework];
        if (source) {
          console.log(`  - ${framework} (${source.url})`);
        }
      }
      console.log('');
    }

    const { selectedFrameworks } = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'selectedFrameworks',
        message: 'Select frameworks to install:',
        choices: Object.keys(PREBUILT_DOCS).map(framework => ({
          name: framework,
          value: framework,
          checked: POPULAR_FRAMEWORKS.includes(framework)
        }))
      }
    ]);

    return selectedFrameworks;
  }
}