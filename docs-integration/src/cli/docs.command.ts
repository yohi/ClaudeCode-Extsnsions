// @docs command implementation

import chalk from 'chalk';
import inquirer from 'inquirer';
import { DocumentService } from '../services/document.service';
import { 
  DocsResponse,
  DocumentSummary,
  DocumentOption,
  SearchResult,
  SearchQuery
} from '../types';
import { DocsCommand as IDocsCommand } from '../types/services';

export class DocsCommand implements IDocsCommand {
  private documentService: DocumentService;

  constructor() {
    this.documentService = new DocumentService();
  }

  async handleDocsQuery(query: string): Promise<DocsResponse> {
    const startTime = Date.now();
    
    try {
      // Build search query
      const searchQuery: SearchQuery = {
        query,
        limit: 20
      };

      // Perform search
      const results = await this.documentService.searchDocuments(searchQuery);
      
      const processingTime = Date.now() - startTime;
      
      return {
        results,
        totalResults: results.length,
        query,
        processingTime
      };
    } catch (error) {
      throw new Error(`Search failed: ${error}`);
    }
  }

  async listAvailableDocs(): Promise<DocumentSummary[]> {
    return this.documentService.listDocuments();
  }

  displaySearchResults(results: SearchResult[]): void {
    if (results.length === 0) {
      console.log(chalk.yellow('No results found.'));
      return;
    }

    console.log(chalk.green(`\nFound ${results.length} results:\n`));

    for (let i = 0; i < results.length; i++) {
      const result = results[i];
      
      console.log(chalk.cyan(`${i + 1}. ${result.title}`));
      console.log(chalk.gray(`   Framework: ${result.context.framework}`));
      console.log(chalk.gray(`   Source: ${result.documentTitle}`));
      console.log(chalk.gray(`   Score: ${result.relevanceScore.toFixed(2)}`));
      
      // Display snippet with highlights
      let snippet = result.snippet;
      for (const highlight of result.highlights.reverse()) {
        const highlightedText = chalk.bgYellow.black(highlight.text);
        snippet = snippet.substring(0, highlight.start) + 
                 highlightedText + 
                 snippet.substring(highlight.end);
      }
      
      console.log(`   ${snippet}\n`);
      
      if (result.url) {
        console.log(chalk.blue(`   URL: ${result.url}\n`));
      }
    }
  }

  async promptDocumentSelection(options: DocumentOption[]): Promise<string> {
    if (options.length === 0) {
      throw new Error('No options provided');
    }

    if (options.length === 1) {
      return options[0].id;
    }

    const { selectedId } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedId',
        message: 'Select a document:',
        choices: options.map(option => ({
          name: `${option.title} (${option.framework}) - ${option.description}`,
          value: option.id
        }))
      }
    ]);

    return selectedId;
  }

  async handleSearch(query?: string, options: any = {}): Promise<void> {
    // If no query provided, prompt for one
    if (!query) {
      const { searchQuery } = await inquirer.prompt([
        {
          type: 'input',
          name: 'searchQuery',
          message: 'Enter your search query:',
          validate: (input) => input.trim().length > 0 || 'Please enter a search query'
        }
      ]);
      query = searchQuery;
    }

    console.log(chalk.blue(`Searching for: ${query}`));

    // Build search query with options
    const searchQuery: SearchQuery = {
      query: query!,
      framework: options.framework,
      category: options.category,
      limit: parseInt(options.limit) || 10
    };

    try {
      const response = await this.handleDocsQuery(searchQuery.query);
      
      console.log(chalk.gray(`Search completed in ${response.processingTime}ms`));
      this.displaySearchResults(response.results);

      // Offer to view detailed results
      if (response.results.length > 0) {
        await this.handleResultSelection(response.results);
      }
    } catch (error) {
      console.error(chalk.red('Search failed:'), error);
    }
  }

  private async handleResultSelection(results: SearchResult[]): Promise<void> {
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: 'View detailed result', value: 'view' },
          { name: 'Open in browser', value: 'open' },
          { name: 'Copy URL', value: 'copy' },
          { name: 'Exit', value: 'exit' }
        ]
      }
    ]);

    switch (action) {
      case 'view':
        await this.viewDetailedResult(results);
        break;
      case 'open':
        await this.openResult(results);
        break;
      case 'copy':
        await this.copyResultUrl(results);
        break;
      case 'exit':
        return;
    }
  }

  private async viewDetailedResult(results: SearchResult[]): Promise<void> {
    const { selectedIndex } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedIndex',
        message: 'Select a result to view:',
        choices: results.map((result, index) => ({
          name: `${result.title} (${result.context.framework})`,
          value: index
        }))
      }
    ]);

    const result = results[selectedIndex];
    
    console.log(chalk.green(`\n=== ${result.title} ===`));
    console.log(chalk.cyan(`Framework: ${result.context.framework}`));
    console.log(chalk.cyan(`Category: ${result.context.category}`));
    console.log(chalk.cyan(`Source: ${result.documentTitle}`));
    console.log(chalk.cyan(`URL: ${result.url}`));
    console.log(chalk.cyan(`Relevance Score: ${result.relevanceScore.toFixed(2)}`));
    
    console.log(chalk.white('\nContent:'));
    console.log(result.snippet);
    
    if (result.context.codeExamples.length > 0) {
      console.log(chalk.yellow('\nCode Examples:'));
      for (const example of result.context.codeExamples) {
        console.log(chalk.gray(`Language: ${example.language}`));
        console.log(chalk.gray(`Description: ${example.description}`));
        console.log(chalk.white('```'));
        console.log(example.code);
        console.log(chalk.white('```\n'));
      }
    }
  }

  private async openResult(results: SearchResult[]): Promise<void> {
    const { selectedIndex } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedIndex',
        message: 'Select a result to open:',
        choices: results.map((result, index) => ({
          name: `${result.title} (${result.context.framework})`,
          value: index
        }))
      }
    ]);

    const result = results[selectedIndex];
    
    if (result.url) {
      const { spawn } = await import('child_process');
      
      // Try to open URL in default browser
      const command = process.platform === 'darwin' ? 'open' : 
                    process.platform === 'win32' ? 'start' : 'xdg-open';
      
      spawn(command, [result.url], { detached: true, stdio: 'ignore' });
      console.log(chalk.green(`Opening ${result.url} in browser...`));
    } else {
      console.log(chalk.yellow('No URL available for this result.'));
    }
  }

  private async copyResultUrl(results: SearchResult[]): Promise<void> {
    const { selectedIndex } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedIndex',
        message: 'Select a result to copy URL:',
        choices: results.map((result, index) => ({
          name: `${result.title} (${result.context.framework})`,
          value: index
        }))
      }
    ]);

    const result = results[selectedIndex];
    
    if (result.url) {
      // Copy to clipboard (simplified - in production you might want to use a clipboard library)
      console.log(chalk.green(`URL: ${result.url}`));
      console.log(chalk.gray('(Copy the URL above)'));
    } else {
      console.log(chalk.yellow('No URL available for this result.'));
    }
  }
}