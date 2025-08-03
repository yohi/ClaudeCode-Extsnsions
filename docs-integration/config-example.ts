// Configuration and help system usage example

import { 
  processDocsMessage, 
  getChatDocsIntegration, 
  getChatConfigManager,
  ChatDocsConfig 
} from './src';

async function demonstrateConfigFeatures() {
  console.log('=== @docs 設定とヘルプ機能のデモ ===\n');

  const integration = getChatDocsIntegration();
  await integration.initialize();

  const configManager = getChatConfigManager();

  // 設定関連のデモ
  console.log('1. 設定機能のデモ\n');

  const configCommands = [
    '@docs config',              // 現在の設定表示
    '@docs config help',         // 設定ヘルプ
    '@docs config set maxResults 8',  // 設定変更
    '@docs config get maxResults',     // 特定の設定値取得
    '@docs config set format plain',  // フォーマット変更
    '@docs config',              // 変更後の設定確認
    '@docs config reset',        // 設定リセット
    '@docs config'               // リセット後の設定確認
  ];

  for (const command of configCommands) {
    console.log(`📝 実行: ${command}`);
    const response = await integration.processMessage(command, 'config-demo-session');
    if (response) {
      console.log(`📋 応答:\n${response.substring(0, 400)}...\n`);
    }
    console.log('─'.repeat(50) + '\n');
  }

  // ヘルプ機能のデモ
  console.log('2. ヘルプ機能のデモ\n');

  const helpCommands = [
    '@docs help',               // 基本ヘルプ
    '@docs help config',        // 設定ヘルプ
    '@docs ?',                  // ヘルプのエイリアス
  ];

  for (const command of helpCommands) {
    console.log(`📝 実行: ${command}`);
    const response = await integration.processMessage(command, 'help-demo-session');
    if (response) {
      console.log(`📋 応答:\n${response.substring(0, 300)}...\n`);
    }
    console.log('─'.repeat(50) + '\n');
  }

  // 設定を使った検索のデモ
  console.log('3. 設定を使った検索のデモ\n');

  // 設定を変更してから検索
  await integration.processMessage('@docs config set maxResults 3', 'search-demo-session');
  await integration.processMessage('@docs config set previewLength 100', 'search-demo-session');

  const searchResponse = await integration.processMessage('@docs react hooks', 'search-demo-session');
  console.log('📝 設定変更後の検索結果:');
  if (searchResponse) {
    console.log(searchResponse.substring(0, 500) + '...\n');
  }

  // 直接設定管理APIの使用例
  console.log('4. 直接設定管理APIの使用例\n');

  // 現在の設定取得
  const currentConfig = configManager.getConfig();
  console.log('現在の設定:', {
    format: currentConfig.defaultFormat,
    maxResults: currentConfig.maxResults,
    previewLength: currentConfig.defaultPreviewLength,
    language: currentConfig.language
  });

  // 設定変更
  console.log('\n設定変更中...');
  await configManager.updateConfig({
    maxResults: 7,
    defaultPreviewLength: 250,
    enablePreview: true,
    highlightQuery: true
  });

  // 変更後の設定確認
  const updatedConfig = configManager.getConfig();
  console.log('変更後の設定:', {
    format: updatedConfig.defaultFormat,
    maxResults: updatedConfig.maxResults,
    previewLength: updatedConfig.defaultPreviewLength,
    enablePreview: updatedConfig.enablePreview
  });

  // 設定のバリデーション
  console.log('\n設定バリデーションテスト:');
  const validation1 = configManager.validateConfig({ maxResults: 25 }); // 無効
  const validation2 = configManager.validateConfig({ maxResults: 10 }); // 有効

  console.log('無効な設定:', validation1);
  console.log('有効な設定:', validation2);

  // 設定オプション取得
  console.log('\n利用可能な設定オプション:');
  const options = configManager.getConfigOptions();
  console.log('フォーマット:', options.format);
  console.log('最大結果数範囲:', `${options.maxResults.min}-${options.maxResults.max}`);
  console.log('プレビュー長範囲:', `${options.previewLength.min}-${options.previewLength.max}`);

  // 設定をデフォルトに戻す
  console.log('\n設定をデフォルトに戻しています...');
  await configManager.resetConfig();
  console.log('設定リセット完了');

  console.log('\n=== デモ終了 ===');
}

// 設定プリファレンス使用例
async function preferencesExample() {
  const configManager = getChatConfigManager();
  
  console.log('\n=== 設定プリファレンス使用例 ===\n');

  // 表示プリファレンス取得
  const displayPrefs = configManager.getDisplayPreferences();
  console.log('表示プリファレンス:', displayPrefs);

  // 検索プリファレンス取得
  const searchPrefs = configManager.getSearchPreferences();
  console.log('検索プリファレンス:', searchPrefs);

  // セッションプリファレンス取得
  const sessionPrefs = configManager.getSessionPreferences();
  console.log('セッションプリファレンス:', sessionPrefs);

  // 設定サマリー取得
  const summary = configManager.getConfigSummary();
  console.log('\n設定サマリー:');
  console.log(summary.substring(0, 400) + '...');
}

// エラーハンドリング例
async function errorHandlingExample() {
  const integration = getChatDocsIntegration();
  await integration.initialize();

  console.log('\n=== エラーハンドリング例 ===\n');

  const errorCommands = [
    '@docs config set unknownKey value',      // 不明な設定キー
    '@docs config set maxResults 100',       // 範囲外の値
    '@docs config set format invalid',       // 無効なフォーマット
    '@docs config set previewLength abc'     // 数値以外の値
  ];

  for (const command of errorCommands) {
    console.log(`📝 実行 (エラー期待): ${command}`);
    const response = await integration.processMessage(command, 'error-demo-session');
    if (response) {
      console.log(`❌ エラー応答: ${response.substring(0, 200)}...\n`);
    }
  }
}

// 実行例
if (require.main === module) {
  demonstrateConfigFeatures()
    .then(() => preferencesExample())
    .then(() => errorHandlingExample())
    .catch(console.error);
}

export { 
  demonstrateConfigFeatures, 
  preferencesExample, 
  errorHandlingExample 
};