// ClaudeCode custom command usage example

import { 
  getClaudeDocsCommand, 
  ClaudeCodeCommandContext,
  ClaudeCodeCommandResult,
  createClaudeCodeDocsPlugin 
} from './src';

async function demonstrateClaudeCodeIntegration() {
  console.log('=== ClaudeCode "claude docs" カスタムコマンド デモ ===\n');

  const command = getClaudeDocsCommand();

  // 様々なコマンドパターンをテスト
  const testCommands: { args: string[]; flags: Record<string, any>; description: string }[] = [
    {
      args: ['help'],
      flags: {},
      description: 'ヘルプ表示'
    },
    {
      args: ['add', 'test-docs', 'https://example.com'],
      flags: { format: 'markdown' },
      description: 'テストドキュメントソースを追加'
    },
    {
      args: ['react', 'hooks'],
      flags: { format: 'markdown', limit: '5' },
      description: 'React hooksを検索（Markdown形式、5件まで）'
    },
    {
      args: ['list'],
      flags: { framework: 'vue' },
      description: 'Vueドキュメント一覧'
    },
    {
      args: ['config', 'show'],
      flags: {},
      description: '現在の設定表示'
    },
    {
      args: ['config', 'set', 'maxResults', '8'],
      flags: {},
      description: '最大結果数を8に設定'
    },
    {
      args: ['select', 'typescript', 'interfaces'],
      flags: { format: 'plain' },
      description: 'TypeScript interfacesの選択（プレーンテキスト形式）'
    },
    {
      args: ['recommend', 'angular'],
      flags: { limit: '3' },
      description: 'Angularのおすすめドキュメント（3件）'
    },
    {
      args: ['status'],
      flags: {},
      description: 'システム状況'
    }
  ];

  for (const testCase of testCommands) {
    console.log(`📝 実行: claude docs ${testCase.args.join(' ')}`);
    console.log(`📋 説明: ${testCase.description}`);
    
    if (Object.keys(testCase.flags).length > 0) {
      const flagsStr = Object.entries(testCase.flags)
        .map(([key, value]) => `--${key} ${value}`)
        .join(' ');
      console.log(`🏁 フラグ: ${flagsStr}`);
    }

    try {
      const context: ClaudeCodeCommandContext = {
        args: testCase.args,
        flags: testCase.flags,
        options: {}
      };

      const result: ClaudeCodeCommandResult = await command.execute(context);

      if (result.success) {
        console.log(`✅ 成功:`);
        if (result.output) {
          // 長い出力は切り詰め
          const output = result.output.length > 300 
            ? result.output.substring(0, 300) + '...' 
            : result.output;
          console.log(output);
        }
      } else {
        console.log(`❌ エラー: ${result.error}`);
      }

    } catch (error) {
      console.log(`❌ 例外: ${error}`);
    }

    console.log('─'.repeat(60) + '\n');
  }
}

// フラグ変換のテスト
function demonstrateFlagConversion() {
  console.log('=== フラグ変換のテスト ===\n');

  const command = getClaudeDocsCommand();

  const testFlags = [
    { format: 'json' },
    { framework: 'react', limit: '10' },
    { sources: true, preview: false },
    { 'preview-length': '150', interactive: true },
    { category: 'components', format: 'plain' }
  ];

  testFlags.forEach((flags, index) => {
    console.log(`テスト ${index + 1}:`);
    console.log(`入力フラグ:`, flags);
    
    // フラグ変換をテスト（内部メソッドなので直接アクセスできないため、実際の使用例を示す）
    const expectedOptions = {
      format: flags.format,
      framework: flags.framework,
      limit: flags.limit ? parseInt(flags.limit) : undefined,
      showSources: flags.sources,
      showPreview: flags.preview !== false,
      previewLength: flags['preview-length'] ? parseInt(flags['preview-length']) : undefined,
      interactive: flags.interactive,
      category: flags.category
    };

    console.log(`期待される変換:`, expectedOptions);
    console.log('');
  });
}

// 補完機能のテスト
function demonstrateCompletions() {
  console.log('=== 補完機能のテスト ===\n');

  const command = getClaudeDocsCommand();

  const partialInputs = [
    '',           // 全候補
    'con',        // config系
    'list',       // list
    'react',      // react
    'help'        // help
  ];

  partialInputs.forEach(partial => {
    const completions = command.getCompletions(partial);
    console.log(`入力: "${partial}"`);
    console.log(`候補: [${completions.slice(0, 5).join(', ')}]`);
    if (completions.length > 5) {
      console.log(`     ...他${completions.length - 5}件`);
    }
    console.log('');
  });
}

// プラグインライフサイクルのテスト
async function demonstratePluginLifecycle() {
  console.log('=== プラグインライフサイクルのテスト ===\n');

  const plugin = createClaudeCodeDocsPlugin();

  console.log(`プラグイン名: ${plugin.name}`);
  console.log(`バージョン: ${plugin.version}`);
  console.log(`説明: ${plugin.description}`);
  console.log('');

  try {
    // インストール
    console.log('📦 プラグインをインストール中...');
    await plugin.onInstall?.();
    console.log('✅ インストール完了\n');

    // アクティベート
    console.log('🚀 プラグインをアクティベート中...');
    await plugin.onActivate?.();
    console.log('✅ アクティベート完了\n');

    // 状態確認
    console.log('📊 プラグイン状態確認...');
    if ('getStatus' in plugin) {
      const status = await (plugin as any).getStatus();
      console.log('状態:', status);
      console.log('');
    }

    // ディアクティベート
    console.log('🛑 プラグインをディアクティベート中...');
    await plugin.onDeactivate?.();
    console.log('✅ ディアクティベート完了\n');

  } catch (error) {
    console.log(`❌ プラグインライフサイクルエラー: ${error}`);
  }
}

// ヘルプ表示のテスト
function demonstrateHelp() {
  console.log('=== ヘルプ表示のテスト ===\n');

  const command = getClaudeDocsCommand();
  const help = command.getHelp();

  console.log('コマンドヘルプ:');
  console.log(help.substring(0, 500) + '...');
  console.log('');
}

// メイン実行関数
async function main() {
  try {
    await demonstrateClaudeCodeIntegration();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    demonstrateFlagConversion();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    demonstrateCompletions();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    await demonstratePluginLifecycle();
    
    console.log('\n' + '='.repeat(80) + '\n');
    
    demonstrateHelp();

    console.log('🎉 ClaudeCode統合デモ完了！');
    console.log('');
    console.log('📚 次のステップ:');
    console.log('1. ./scripts/install-plugin.sh を実行してプラグインをインストール');
    console.log('2. ClaudeCodeを再起動');
    console.log('3. "claude docs help" でヘルプを確認');
    console.log('4. "claude docs react hooks" で検索を試す');

  } catch (error) {
    console.error('❌ デモ実行エラー:', error);
  }
}

// 実行
if (require.main === module) {
  main();
}

export { 
  demonstrateClaudeCodeIntegration,
  demonstrateFlagConversion,
  demonstrateCompletions,
  demonstratePluginLifecycle,
  demonstrateHelp
};