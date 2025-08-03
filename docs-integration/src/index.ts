// Main library exports

export * from './types';
export * from './services/document.service';
export * from './services/crawler.service';
export * from './services/search.service';
export * from './models/database';
export * from './models/document.model';
export * from './config/settings';
export * from './config/defaults';
export * from './utils/validation';

// Chat integration exports
export * from './chat';
export * from './chat/formatters';
export * from './chat/preview';
export * from './chat/config';
export * from './cli/chat-integration';

// ClaudeCode integration exports
export * from './claudecode-integration';

// Main initialization function
export { getDatabaseManager } from './models/database';
export { getConfigManager } from './config/settings';