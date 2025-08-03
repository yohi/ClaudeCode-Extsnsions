// Preview and selection functionality usage example

import { 
  processDocsMessage, 
  getChatDocsIntegration, 
  getDocumentPreview,
  DocumentPreview 
} from './src';

async function demonstratePreviewFeatures() {
  console.log('=== @docs プレビューと選択機能のデモ ===\n');

  const integration = getChatDocsIntegration();
  await integration.initialize();

  const preview = getDocumentPreview();

  // デモンストレーション用のメッセージ
  const demoMessages = [
    // 基本的な検索（プレビュー付き）
    '@docs react hooks',
    
    // ドキュメント選択機能
    '@docs select vue composition api',
    
    // おすすめ機能
    '@docs recommend typescript',
    
    // 特定ドキュメントのプレビュー（実際のIDが必要）
    // '@docs preview abc12345',
    
    // フレームワーク指定のおすすめ
    '@docs recommend react getting started'
  ];

  console.log('1. 基本的な@docsコマンドのデモ\n');

  for (const message of demoMessages) {
    console.log(`📝 入力: ${message}`);
    try {
      const response = await integration.processMessage(message, 'demo-session', {
        format: 'markdown',
        showPreview: true,
        previewLength: 150,
        limit: 3
      });
      
      if (response) {
        console.log(`📋 応答:\n${response.substring(0, 500)}...\n`);
      } else {
        console.log('❌ @docsコマンドではありません\n');
      }
    } catch (error) {
      console.log(`❌ エラー: ${error}\n`);
    }
    
    console.log('─'.repeat(50) + '\n');
  }

  // 直接プレビュー機能の使用例
  console.log('2. 直接プレビュー機能のデモ\n');

  try {
    // 検索とプレビューを組み合わせた機能
    console.log('🔍 検索とプレビューの組み合わせ:');
    const searchResult = await preview.searchWithPreviews('react state management');
    
    console.log(`検索結果数: ${searchResult.results.length}`);
    console.log(`選択候補数: ${searchResult.selections.length}`);
    console.log(`フォーマット済み出力:\n${searchResult.formattedOutput.substring(0, 300)}...\n`);

    // おすすめ機能の直接使用
    console.log('💡 おすすめ機能の直接使用:');
    const recommendations = await preview.getRecommendations('getting started', 'react');
    
    console.log(`おすすめ数: ${recommendations.length}`);
    recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec.title} (${rec.framework}) - 信頼度: ${Math.round(rec.confidence * 100)}%`);
      console.log(`   プレビュー: ${rec.preview.substring(0, 100)}...\n`);
    });

  } catch (error) {
    console.log(`❌ 直接プレビュー機能エラー: ${error}\n`);
  }

  // セッション統計の表示
  console.log('3. セッション統計\n');
  
  const stats = await integration.getQuickStats();
  console.log(`利用可能ドキュメント数: ${stats.total}`);
  console.log(`対応フレームワーク: ${stats.frameworks.join(', ')}`);
  
  const suggestions = integration.getSuggestions('demo-session');
  console.log(`セッション提案: ${suggestions.slice(0, 3).join(', ')}`);
  
  console.log('\n=== デモ終了 ===');
}

// 使用例関数
async function quickPreviewExample() {
  const integration = getChatDocsIntegration();
  await integration.initialize();

  // 簡単な使用例
  const commands = [
    '@docs react useState', // 基本検索
    '@docs select typescript interfaces', // 選択機能
    '@docs recommend vue' // おすすめ機能
  ];

  for (const cmd of commands) {
    console.log(`\n実行: ${cmd}`);
    const result = await integration.processMessage(cmd, 'quick-session');
    if (result) {
      // 結果の最初の200文字を表示
      console.log(result.substring(0, 200) + '...');
    }
  }
}

// 実行例
if (require.main === module) {
  demonstratePreviewFeatures().catch(console.error);
}

export { demonstratePreviewFeatures, quickPreviewExample };