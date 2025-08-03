// Main chat integration interface for @docs functionality

import { getChatDocsHandler, ChatDocsOptions } from '../cli/chat-integration';
import { getDatabaseManager } from '../models/database';

export interface ChatMessage {
  content: string;
  isUser: boolean;
  timestamp: Date;
  metadata?: {
    command?: string;
    results?: any;
    error?: string;
  };
}

export interface ChatSession {
  id: string;
  messages: ChatMessage[];
  context: ChatContext;
}

export interface ChatContext {
  currentFramework?: string;
  recentSearches: string[];
  preferredFormat: 'markdown' | 'plain' | 'json';
  showSources: boolean;
}

export class ChatDocsIntegration {
  private docsHandler = getChatDocsHandler();
  private sessions = new Map<string, ChatSession>();

  /**
   * Initialize the chat docs integration
   */
  async initialize(): Promise<void> {
    try {
      const dbManager = getDatabaseManager();
      await dbManager.initialize();
      await dbManager.migrate();
    } catch (error) {
      console.error('Failed to initialize chat docs integration:', error);
      throw error;
    }
  }

  /**
   * Process a chat message and return response if it contains @docs command
   */
  async processMessage(
    message: string, 
    sessionId: string = 'default',
    options: Partial<ChatDocsOptions> = {}
  ): Promise<string | null> {
    // Check if message contains @docs command
    const docsMatch = this.extractDocsCommand(message);
    if (!docsMatch) {
      return null; // Not a @docs command
    }

    // Get or create session
    const session = this.getOrCreateSession(sessionId);
    
    // Update context based on message
    this.updateContext(session.context, docsMatch.query);
    
    // Merge options with session context
    const mergedOptions: ChatDocsOptions = {
      format: session.context.preferredFormat,
      showSources: session.context.showSources,
      framework: session.context.currentFramework || undefined,
      ...options
    };

    try {
      // Process the @docs command
      const response = await this.docsHandler.handleDocsCommand(docsMatch.query, mergedOptions);
      
      // Add to session history
      this.addMessageToSession(session, message, true);
      this.addMessageToSession(session, response, false, {
        command: '@docs',
        results: docsMatch.query
      });
      
      return response;
    } catch (error) {
      const errorResponse = `❌ Error processing @docs command: ${error}`;
      this.addMessageToSession(session, message, true);
      this.addMessageToSession(session, errorResponse, false, {
        command: '@docs',
        error: String(error)
      });
      
      return errorResponse;
    }
  }

  /**
   * Extract @docs command from message
   */
  private extractDocsCommand(message: string): { query: string; fullMatch: string } | null {
    // Match @docs followed by optional content
    const patterns = [
      /@docs\s+(.+)/i,           // @docs query
      /@docs$/i,                 // @docs alone
      /^docs\s+(.+)/i,          // docs query (alternative)
      /^docs$/i                  // docs alone (alternative)
    ];

    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        return {
          query: match[1] || '',
          fullMatch: match[0]
        };
      }
    }

    return null;
  }

  /**
   * Get or create chat session
   */
  private getOrCreateSession(sessionId: string): ChatSession {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, {
        id: sessionId,
        messages: [],
        context: {
          recentSearches: [],
          preferredFormat: 'markdown',
          showSources: true
        }
      });
    }
    return this.sessions.get(sessionId)!;
  }

  /**
   * Update session context based on user interaction
   */
  private updateContext(context: ChatContext, query: string): void {
    if (query && query.trim()) {
      // Add to recent searches
      context.recentSearches.unshift(query.trim());
      if (context.recentSearches.length > 10) {
        context.recentSearches = context.recentSearches.slice(0, 10);
      }
      
      // Try to detect framework preference
      const frameworks = ['react', 'vue', 'angular', 'svelte', 'nextjs', 'nuxt', 'typescript', 'nodejs'];
      const detectedFramework = frameworks.find(fw => 
        query.toLowerCase().includes(fw) || 
        context.recentSearches.some(search => search.toLowerCase().includes(fw))
      );
      
      if (detectedFramework) {
        context.currentFramework = detectedFramework;
      }
    }
  }

  /**
   * Add message to session history
   */
  private addMessageToSession(
    session: ChatSession, 
    content: string, 
    isUser: boolean, 
    metadata?: any
  ): void {
    session.messages.push({
      content,
      isUser,
      timestamp: new Date(),
      metadata
    });

    // Keep only last 50 messages per session
    if (session.messages.length > 50) {
      session.messages = session.messages.slice(-50);
    }
  }

  /**
   * Get session history
   */
  getSessionHistory(sessionId: string): ChatMessage[] {
    const session = this.sessions.get(sessionId);
    return session ? session.messages : [];
  }

  /**
   * Clear session history
   */
  clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  /**
   * Get session context
   */
  getSessionContext(sessionId: string): ChatContext | null {
    const session = this.sessions.get(sessionId);
    return session ? session.context : null;
  }

  /**
   * Update session preferences
   */
  updateSessionPreferences(
    sessionId: string, 
    preferences: Partial<ChatContext>
  ): void {
    const session = this.getOrCreateSession(sessionId);
    Object.assign(session.context, preferences);
  }

  /**
   * Get suggestions based on current context
   */
  getSuggestions(sessionId: string): string[] {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return [
        '@docs help',
        '@docs list',
        '@docs react hooks',
        '@docs typescript interfaces'
      ];
    }

    const suggestions: string[] = [];
    
    // Add framework-specific suggestions
    if (session.context.currentFramework) {
      const fw = session.context.currentFramework;
      suggestions.push(
        `@docs ${fw} getting started`,
        `@docs ${fw} best practices`,
        `@docs ${fw} api reference`
      );
    }
    
    // Add general suggestions
    suggestions.push(
      '@docs list',
      '@docs status',
      '@docs help'
    );
    
    // Add recent search variations
    session.context.recentSearches.slice(0, 2).forEach(search => {
      suggestions.push(`@docs ${search} examples`);
    });
    
    return suggestions.slice(0, 8); // Limit to 8 suggestions
  }

  /**
   * Check if docs system is ready
   */
  async isReady(): Promise<boolean> {
    try {
      const stats = await this.docsHandler['documentService'].getDocumentStats();
      return stats.total > 0;
    } catch {
      return false;
    }
  }

  /**
   * Get quick stats for chat interface
   */
  async getQuickStats(): Promise<{ total: number; frameworks: string[] }> {
    try {
      const stats = await this.docsHandler['documentService'].getDocumentStats();
      return {
        total: stats.total,
        frameworks: Object.keys(stats.byFramework)
      };
    } catch {
      return { total: 0, frameworks: [] };
    }
  }
}

// Export singleton instance
let chatDocsIntegration: ChatDocsIntegration | null = null;

export function getChatDocsIntegration(): ChatDocsIntegration {
  if (!chatDocsIntegration) {
    chatDocsIntegration = new ChatDocsIntegration();
  }
  return chatDocsIntegration;
}

// Helper function for easy integration
export async function processDocsMessage(
  message: string,
  sessionId?: string,
  options?: Partial<ChatDocsOptions>
): Promise<string | null> {
  const integration = getChatDocsIntegration();
  await integration.initialize();
  return integration.processMessage(message, sessionId, options);
}