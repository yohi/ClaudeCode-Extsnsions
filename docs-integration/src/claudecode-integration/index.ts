// ClaudeCode integration entry point

export * from './command';
export * from './plugin';

// Main plugin export for ClaudeCode
export { createClaudeCodeDocsPlugin as default } from './plugin';