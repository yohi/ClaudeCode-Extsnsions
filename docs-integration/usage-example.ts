// Usage example for @docs chat integration

import { 
  processDocsMessage, 
  getChatDocsIntegration, 
  ChatDocsIntegration 
} from './src';

async function exampleUsage() {
  console.log('=== ClaudeCode @docs Integration Example ===\n');

  // Simple usage - process a single message
  console.log('1. Simple message processing:');
  const response1 = await processDocsMessage('@docs react hooks');
  console.log(response1);
  console.log('\n' + '='.repeat(50) + '\n');

  // Advanced usage with session management
  console.log('2. Advanced usage with session:');
  const integration = getChatDocsIntegration();
  await integration.initialize();

  // Process multiple messages in a session
  const sessionId = 'user-123';
  
  const messages = [
    '@docs react hooks',
    '@docs vue composition api',
    '@docs list react',
    '@docs status',
    '@docs help'
  ];

  for (const message of messages) {
    console.log(`Input: ${message}`);
    const response = await integration.processMessage(message, sessionId, {
      format: 'compact',
      showSources: true
    });
    console.log(`Output: ${response?.substring(0, 200)}...\n`);
  }

  // Get session suggestions
  console.log('3. Session suggestions:');
  const suggestions = integration.getSuggestions(sessionId);
  console.log('Suggested commands:', suggestions);
  console.log('\n' + '='.repeat(50) + '\n');

  // Get system stats
  console.log('4. System stats:');
  const stats = await integration.getQuickStats();
  console.log('Stats:', stats);
  console.log('\n');

  // Check if system is ready
  console.log('5. System status:');
  const isReady = await integration.isReady();
  console.log('System ready:', isReady);
}

// Run example if this file is executed directly
if (require.main === module) {
  exampleUsage().catch(console.error);
}