// Web crawler service for document extraction

import puppeteer, { Browser } from 'puppeteer';
import * as cheerio from 'cheerio';
import axios from 'axios';
import { URL } from 'url';
import { 
  CrawlOptions, 
  CrawlResult, 
  ExtractedContent, 
  StructuredDocument, 
  CrawlStatus,
  Heading,
  CodeBlock,
  Link
} from '../types';
import { CrawlerService } from '../types/services';
import { v4 as uuidv4 } from 'uuid';

export class WebCrawlerService implements CrawlerService {
  private browser: Browser | null = null;
  private crawlStatuses = new Map<string, CrawlStatus>();

  async crawlSite(url: string, options: CrawlOptions): Promise<CrawlResult> {
    const crawlId = uuidv4();
    
    try {
      // Initialize crawl status
      this.crawlStatuses.set(crawlId, {
        id: crawlId,
        status: 'running',
        progress: 0,
        message: 'Starting crawl...'
      });

      const baseUrl = new URL(url);
      const visitedUrls = new Set<string>();
      const toVisit = [url];
      const extractedPages: ExtractedContent[] = [];

      await this.initBrowser();

      let processedCount = 0;
      const maxPages = Math.pow(options.maxDepth + 1, 3); // Rough estimate

      while (toVisit.length > 0 && extractedPages.length < maxPages) {
        const currentUrl = toVisit.shift()!;
        
        if (visitedUrls.has(currentUrl)) {
          continue;
        }

        visitedUrls.add(currentUrl);
        processedCount++;

        // Update status
        this.crawlStatuses.set(crawlId, {
          id: crawlId,
          status: 'running',
          progress: Math.min((processedCount / maxPages) * 100, 90),
          message: `Processing: ${currentUrl}`
        });

        try {
          const content = await this.extractContentFromUrl(currentUrl);
          extractedPages.push(content);

          // Find additional URLs to crawl
          if (this.getUrlDepth(currentUrl, baseUrl.href) < options.maxDepth) {
            const newUrls = this.extractLinks(content, baseUrl, options);
            toVisit.push(...newUrls.filter(newUrl => !visitedUrls.has(newUrl)));
          }
        } catch (error) {
          console.warn(`Failed to crawl ${currentUrl}:`, error);
        }
      }

      // Create structured document
      const structuredDoc: StructuredDocument = {
        url: baseUrl.href,
        title: extractedPages[0]?.title || 'Unknown',
        content: extractedPages[0] || {
          title: 'Unknown',
          content: '',
          htmlContent: '',
          headings: [],
          codeBlocks: [],
          links: []
        },
        metadata: {
          language: 'en', // TODO: Detect language
          tags: this.extractTags(extractedPages),
          category: this.detectCategory(baseUrl.href),
          officialSource: true, // TODO: Detect if official
          crawlDepth: options.maxDepth,
          pageCount: extractedPages.length,
          size: extractedPages.reduce((sum, page) => sum + page.content.length, 0)
        }
      };

      // Update final status
      this.crawlStatuses.set(crawlId, {
        id: crawlId,
        status: 'completed',
        progress: 100,
        message: `Completed: ${extractedPages.length} pages processed`
      });

      return {
        success: true,
        document: {
          id: uuidv4(),
          title: structuredDoc.title,
          url: structuredDoc.url,
          type: 'custom',
          framework: this.detectFramework(baseUrl.href),
          description: this.generateDescription(structuredDoc),
          crawlDate: new Date(),
          lastUpdated: new Date(),
          teamShared: false,
          metadata: structuredDoc.metadata,
          content: extractedPages.map((page, index) => ({
            id: uuidv4(),
            path: `page-${index}`,
            title: page.title,
            content: page.content,
            htmlContent: page.htmlContent,
            headings: page.headings,
            codeBlocks: page.codeBlocks,
            links: page.links,
            embeddings: [] // TODO: Generate embeddings
          })),
          status: 'active'
        },
        pagesProcessed: extractedPages.length,
        totalPages: extractedPages.length
      };

    } catch (error) {
      this.crawlStatuses.set(crawlId, {
        id: crawlId,
        status: 'error',
        progress: 0,
        message: `Error: ${error}`
      });

      return {
        success: false,
        error: `Crawl failed: ${error}`,
        pagesProcessed: 0,
        totalPages: 0
      };
    } finally {
      await this.closeBrowser();
    }
  }

  async extractContent(html: string): Promise<ExtractedContent> {
    const $ = cheerio.load(html);
    
    // Remove unwanted elements
    $('script, style, nav, footer, .advertisement, .ads').remove();
    
    // Extract title
    const title = $('title').text().trim() || $('h1').first().text().trim() || 'Untitled';
    
    // Extract main content
    const mainSelectors = ['main', 'article', '.content', '.docs', '.documentation', 'body'];
    let mainElement = null;
    
    for (const selector of mainSelectors) {
      mainElement = $(selector).first();
      if (mainElement.length > 0) break;
    }
    
    if (!mainElement || mainElement.length === 0) {
      mainElement = $('body');
    }
    
    // Extract text content
    const content = mainElement.text().replace(/\s+/g, ' ').trim();
    
    // Extract headings
    const headings: Heading[] = [];
    mainElement.find('h1, h2, h3, h4, h5, h6').each((_, el) => {
      const $el = $(el);
      const tagName = (el as any).name || (el as any).tagName;
      if (tagName) {
        headings.push({
          level: parseInt(tagName.charAt(1)),
          text: $el.text().trim(),
          id: $el.attr('id') || undefined
        });
      }
    });
    
    // Extract code blocks
    const codeBlocks: CodeBlock[] = [];
    mainElement.find('pre, code').each((_, el) => {
      const $el = $(el);
      const language = this.detectCodeLanguage($el);
      const code = $el.text().trim();
      
      if (code.length > 10) { // Only include substantial code blocks
        const caption = $el.prev('p').text().trim();
        codeBlocks.push({
          language,
          code,
          caption: caption || undefined
        });
      }
    });
    
    // Extract links
    const links: Link[] = [];
    mainElement.find('a[href]').each((_, el) => {
      const $el = $(el);
      const href = $el.attr('href');
      const text = $el.text().trim();
      
      if (href && text) {
        const baseHost = new URL(href, 'http://localhost').hostname;
        links.push({
          text,
          url: href,
          external: href.startsWith('http') && !href.includes(baseHost)
        });
      }
    });
    
    return {
      title,
      content,
      htmlContent: mainElement.html() || '',
      headings,
      codeBlocks,
      links
    };
  }

  async structureContent(content: ExtractedContent): Promise<StructuredDocument> {
    // This is a simplified implementation
    // In a real scenario, you might want to use AI to better structure the content
    
    return {
      url: '', // Will be set by caller
      title: content.title,
      content,
      metadata: {
        language: 'en',
        tags: [],
        category: 'general',
        officialSource: false,
        crawlDepth: 0,
        pageCount: 1,
        size: content.content.length
      }
    };
  }

  async getCrawlStatus(crawlId: string): Promise<CrawlStatus> {
    const status = this.crawlStatuses.get(crawlId);
    if (!status) {
      throw new Error(`Crawl status not found for ID: ${crawlId}`);
    }
    return status;
  }

  private async initBrowser(): Promise<void> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
  }

  private async closeBrowser(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  private async extractContentFromUrl(url: string): Promise<ExtractedContent> {
    try {
      // Try using Puppeteer for dynamic content
      if (this.browser) {
        const page = await this.browser.newPage();
        await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
        const html = await page.content();
        await page.close();
        
        const content = await this.extractContent(html);
        return { ...content, title: content.title || url };
      }
    } catch (error) {
      console.warn(`Puppeteer failed for ${url}, falling back to axios:`, error);
    }

    // Fallback to axios for static content
    try {
      const response = await axios.get(url, {
        timeout: 30000,
        headers: {
          'User-Agent': 'ClaudeCode-Docs-Bot/1.0'
        }
      });
      
      const content = await this.extractContent(response.data);
      return { ...content, title: content.title || url };
    } catch (error) {
      throw new Error(`Failed to fetch content from ${url}: ${error}`);
    }
  }

  private extractLinks(content: ExtractedContent, baseUrl: URL, options: CrawlOptions): string[] {
    const links: string[] = [];
    
    for (const link of content.links) {
      try {
        const linkUrl = new URL(link.url, baseUrl.href);
        
        // Check if we should follow this link
        if (!options.followExternalLinks && linkUrl.hostname !== baseUrl.hostname) {
          continue;
        }
        
        // Check include/exclude patterns
        if (!this.matchesPatterns(linkUrl.pathname, options.includePatterns, options.excludePatterns)) {
          continue;
        }
        
        links.push(linkUrl.href);
      } catch {
        // Invalid URL, skip
      }
    }
    
    return links;
  }

  private matchesPatterns(path: string, includePatterns: string[], excludePatterns: string[]): boolean {
    // Simple pattern matching - in production, you might want to use a library like minimatch
    for (const pattern of excludePatterns) {
      if (path.includes(pattern.replace(/\*\*/g, '').replace(/\*/g, ''))) {
        return false;
      }
    }
    
    if (includePatterns.length === 0) {
      return true;
    }
    
    for (const pattern of includePatterns) {
      if (path.includes(pattern.replace(/\*\*/g, '').replace(/\*/g, ''))) {
        return true;
      }
    }
    
    return false;
  }

  private getUrlDepth(url: string, baseUrl: string): number {
    try {
      const urlObj = new URL(url);
      const baseUrlObj = new URL(baseUrl);
      
      if (urlObj.hostname !== baseUrlObj.hostname) {
        return 0;
      }
      
      const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
      const basePathParts = baseUrlObj.pathname.split('/').filter(part => part.length > 0);
      
      return Math.max(0, pathParts.length - basePathParts.length);
    } catch {
      return 0;
    }
  }

  private detectCodeLanguage($el: any): string {
    // Try to detect language from class names
    const className = $el.attr('class') || '';
    const matches = className.match(/language-(\w+)|lang-(\w+)|\b(\w+)\b/);
    
    if (matches) {
      const lang = matches[1] || matches[2] || matches[3];
      if (['javascript', 'typescript', 'python', 'java', 'html', 'css', 'json', 'yaml', 'bash', 'shell'].includes(lang.toLowerCase())) {
        return lang.toLowerCase();
      }
    }
    
    return 'text';
  }

  private extractTags(pages: ExtractedContent[]): string[] {
    const tags = new Set<string>();
    
    for (const page of pages) {
      // Extract potential tags from headings
      for (const heading of page.headings) {
        const words = heading.text.toLowerCase().split(/\s+/);
        for (const word of words) {
          if (word.length > 3 && word.length < 15) {
            tags.add(word);
          }
        }
      }
    }
    
    return Array.from(tags).slice(0, 10); // Limit to 10 tags
  }

  private detectCategory(url: string): string {
    const urlLower = url.toLowerCase();
    
    if (urlLower.includes('react')) return 'react';
    if (urlLower.includes('vue')) return 'vue';
    if (urlLower.includes('angular')) return 'angular';
    if (urlLower.includes('node')) return 'nodejs';
    if (urlLower.includes('express')) return 'express';
    if (urlLower.includes('next')) return 'nextjs';
    if (urlLower.includes('nuxt')) return 'nuxt';
    if (urlLower.includes('svelte')) return 'svelte';
    if (urlLower.includes('typescript')) return 'typescript';
    if (urlLower.includes('tailwind')) return 'css';
    if (urlLower.includes('vite') || urlLower.includes('webpack')) return 'build-tools';
    if (urlLower.includes('jest') || urlLower.includes('vitest')) return 'testing';
    
    return 'general';
  }

  private detectFramework(url: string): string {
    const urlLower = url.toLowerCase();
    
    if (urlLower.includes('react.dev')) return 'react';
    if (urlLower.includes('vuejs.org')) return 'vue';
    if (urlLower.includes('angular.io')) return 'angular';
    if (urlLower.includes('nodejs.org')) return 'nodejs';
    if (urlLower.includes('expressjs.com')) return 'express';
    if (urlLower.includes('nextjs.org')) return 'nextjs';
    if (urlLower.includes('nuxt.com')) return 'nuxt';
    if (urlLower.includes('svelte.dev')) return 'svelte';
    if (urlLower.includes('typescriptlang.org')) return 'typescript';
    if (urlLower.includes('tailwindcss.com')) return 'tailwindcss';
    if (urlLower.includes('vitejs.dev')) return 'vite';
    if (urlLower.includes('webpack.js.org')) return 'webpack';
    if (urlLower.includes('jestjs.io')) return 'jest';
    if (urlLower.includes('vitest.dev')) return 'vitest';
    
    return 'custom';
  }

  private generateDescription(doc: StructuredDocument): string {
    const title = doc.title;
    const framework = this.detectFramework(doc.url);
    const pageCount = doc.metadata.pageCount;
    
    return `${title} - ${framework} documentation with ${pageCount} pages`;
  }
}