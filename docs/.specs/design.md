# Design Document

## Overview

The ClaudeCodeExtension is designed as a modular, privacy-first system that extends ClaudeCode with intelligent documentation integration and AI-powered code assistance. The architecture follows a microservices pattern using TypeScript and NestJS, with a clear separation between client-side operations and server-side processing. The system prioritizes user privacy through local-first processing, encryption, and GitHub-based team collaboration.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "ClaudeCode Extension"
        UI[Extension UI]
        Core[Core Extension Logic]
        Config[Configuration Manager]
    end
    
    subgraph "Local Services"
        IndexService[Indexing Service]
        EmbedService[Embedding Service]
        CryptoService[Encryption Service]
        FileWatcher[File Watcher]
    end
    
    subgraph "AI Integration"
        AIAgent[AI Agent]
        DocAnalyzer[Documentation Analyzer]
        ContextBuilder[Context Builder]
        UsageTracker[Usage Tracker]
    end
    
    subgraph "External Services"
        GitHub[GitHub API]
        ClaudeAPI[Claude API]
        DocSources[Documentation Sources]
    end
    
    subgraph "Data Storage"
        LocalCache[(Local Cache)]
        GitRepo[(GitHub Repository)]
        EncryptedIndex[(Encrypted Indexes)]
    end
    
    UI --> Core
    Core --> IndexService
    Core --> AIAgent
    IndexService --> EmbedService
    IndexService --> CryptoService
    IndexService --> FileWatcher
    AIAgent --> DocAnalyzer
    AIAgent --> ContextBuilder
    AIAgent --> UsageTracker
    
    Core --> GitHub
    AIAgent --> ClaudeAPI
    DocAnalyzer --> DocSources
    
    IndexService --> LocalCache
    Core --> GitRepo
    CryptoService --> EncryptedIndex
```

### Service Architecture

The system is built using NestJS microservices architecture with the following core services:

1. **Extension Core Service**: Main orchestration and ClaudeCode integration
2. **Indexing Service**: File processing and embedding generation
3. **Documentation Service**: External documentation crawling and management
4. **AI Integration Service**: Claude API integration and context management
5. **GitHub Sync Service**: Team collaboration and data synchronization
6. **Security Service**: Encryption, privacy controls, and data protection

## Components and Interfaces

### Core Extension Component

```typescript
@Injectable()
export class ClaudeCodeExtension {
  constructor(
    private readonly indexingService: IndexingService,
    private readonly documentationService: DocumentationService,
    private readonly aiService: AIIntegrationService,
    private readonly githubService: GitHubSyncService,
    private readonly securityService: SecurityService
  ) {}

  async initialize(): Promise<void> {
    await this.loadConfiguration();
    await this.startFileWatching();
    await this.syncWithGitHub();
    await this.startAutoIndexing();
  }

  async processUserQuery(query: string, context: ProjectContext): Promise<AIResponse> {
    const relevantDocs = await this.documentationService.findRelevantDocs(context);
    const projectContext = await this.indexingService.getProjectContext(query);
    return this.aiService.generateResponse(query, { ...context, relevantDocs, projectContext });
  }
}
```

### Indexing Service

```typescript
@Injectable()
export class IndexingService {
  private readonly embeddingService: EmbeddingService;
  private readonly encryptionService: EncryptionService;
  private readonly fileWatcher: FileWatcherService;

  async indexProject(projectPath: string): Promise<IndexResult> {
    const eligibleFiles = await this.getEligibleFiles(projectPath);
    const embeddings = await this.generateEmbeddings(eligibleFiles);
    const encryptedEmbeddings = await this.encryptionService.encrypt(embeddings);
    
    return this.storeIndex(encryptedEmbeddings);
  }

  async incrementalUpdate(changedFiles: string[]): Promise<void> {
    const newEmbeddings = await this.generateEmbeddings(changedFiles);
    await this.updateIndex(newEmbeddings);
  }

  private async getEligibleFiles(projectPath: string): Promise<string[]> {
    const allFiles = await this.fileWatcher.scanDirectory(projectPath);
    return this.filterFiles(allFiles);
  }

  private filterFiles(files: string[]): string[] {
    // Apply .gitignore, .cursorignore, and size filters
    return files.filter(file => 
      !this.isIgnored(file) && 
      !this.isBinaryFile(file) && 
      this.isWithinSizeLimit(file)
    );
  }
}
```

### Documentation Service

```typescript
@Injectable()
export class DocumentationService {
  private readonly crawlerService: CrawlerService;
  private readonly dependencyAnalyzer: DependencyAnalyzer;
  private readonly versionMatcher: VersionMatcher;

  async autoDiscoverDocumentation(projectPath: string): Promise<DocumentationSource[]> {
    const dependencies = await this.dependencyAnalyzer.analyzeDependencies(projectPath);
    const codePatterns = await this.dependencyAnalyzer.analyzeCodePatterns(projectPath);
    
    const documentationSources = await Promise.all([
      this.mapDependenciesToDocs(dependencies),
      this.mapPatternsToTechnologies(codePatterns)
    ]);

    return documentationSources.flat();
  }

  async addDocumentationSource(url: string): Promise<DocumentationSource> {
    const crawledContent = await this.crawlerService.crawlSite(url);
    const processedContent = await this.processDocumentation(crawledContent);
    
    return this.storeDocumentation(processedContent);
  }

  async findRelevantDocs(context: ProjectContext): Promise<DocumentationSource[]> {
    const relevantSources = await this.queryDocumentationIndex(context);
    return this.rankByRelevance(relevantSources, context);
  }

  private async mapDependenciesToDocs(dependencies: Dependency[]): Promise<DocumentationSource[]> {
    return Promise.all(
      dependencies.map(async dep => {
        const docUrl = await this.resolveDocumentationUrl(dep);
        const version = await this.versionMatcher.matchVersion(dep.version, docUrl);
        return this.addDocumentationSource(`${docUrl}/${version}`);
      })
    );
  }
}
```

### AI Integration Service

```typescript
@Injectable()
export class AIIntegrationService {
  private readonly contextBuilder: ContextBuilderService;
  private readonly usageTracker: UsageTrackerService;
  private readonly claudeClient: ClaudeAPIClient;

  async generateResponse(
    query: string, 
    context: EnhancedContext
  ): Promise<AIResponse> {
    const optimizedContext = await this.contextBuilder.buildContext(query, context);
    const response = await this.claudeClient.generateResponse(query, optimizedContext);
    
    // Track documentation usage
    await this.usageTracker.trackDocumentationUsage(
      optimizedContext.documentationSources,
      response
    );

    return this.enhanceResponseWithAttribution(response, optimizedContext);
  }

  private enhanceResponseWithAttribution(
    response: AIResponse, 
    context: EnhancedContext
  ): AIResponse {
    return {
      ...response,
      sourceAttribution: context.documentationSources.map(source => ({
        name: source.name,
        url: source.url,
        relevanceScore: source.relevanceScore,
        sectionsUsed: source.sectionsUsed
      })),
      usageStatistics: this.usageTracker.getUsageStatistics()
    };
  }
}
```

### GitHub Sync Service

```typescript
@Injectable()
export class GitHubSyncService {
  private readonly githubClient: GitHubAPIClient;
  private readonly conflictResolver: ConflictResolverService;

  async syncIndexes(projectPath: string): Promise<SyncResult> {
    const localIndexes = await this.loadLocalIndexes(projectPath);
    const remoteIndexes = await this.fetchRemoteIndexes();
    
    if (this.hasConflicts(localIndexes, remoteIndexes)) {
      return this.conflictResolver.resolveConflicts(localIndexes, remoteIndexes);
    }

    return this.mergeAndPush(localIndexes, remoteIndexes);
  }

  async setupGitHubActions(projectPath: string): Promise<void> {
    const workflowTemplate = await this.generateWorkflowTemplate();
    await this.githubClient.createWorkflow(projectPath, workflowTemplate);
  }

  private generateWorkflowTemplate(): GitHubWorkflow {
    return {
      name: 'ClaudeCode Documentation Indexing',
      on: {
        schedule: [{ cron: '0 2 * * *' }], // Daily at 2 AM
        push: { branches: ['main'] },
        workflow_dispatch: {}
      },
      jobs: {
        index: {
          'runs-on': 'ubuntu-latest',
          steps: [
            { uses: 'actions/checkout@v3' },
            { uses: 'actions/setup-node@v3', with: { 'node-version': '18' } },
            { run: 'npm install -g @claudecode/indexer' },
            { run: 'claudecode-index --project . --output .claudecode/indexes' },
            { run: 'git add .claudecode/indexes && git commit -m "Update indexes" && git push' }
          ]
        }
      }
    };
  }
}
```

## Data Models

### Core Data Structures

```typescript
interface ProjectContext {
  projectPath: string;
  dependencies: Dependency[];
  codePatterns: CodePattern[];
  fileStructure: FileNode[];
  configuration: ExtensionConfig;
}

interface DocumentationSource {
  id: string;
  name: string;
  url: string;
  version: string;
  type: 'framework' | 'library' | 'api' | 'custom';
  lastUpdated: Date;
  relevanceScore: number;
  sectionsUsed: string[];
  autoDiscovered: boolean;
}

interface IndexedFile {
  path: string;
  hash: string;
  embeddings: EncryptedEmbedding[];
  lastModified: Date;
  size: number;
  language: string;
}

interface EncryptedEmbedding {
  id: string;
  encryptedData: string;
  metadata: EmbeddingMetadata;
  createdAt: Date;
}

interface EmbeddingMetadata {
  obfuscatedPath: string;
  chunkIndex: number;
  tokenCount: number;
  language: string;
}

interface AIResponse {
  content: string;
  sourceAttribution: SourceAttribution[];
  usageStatistics: UsageStatistics;
  confidence: number;
  processingTime: number;
}

interface SourceAttribution {
  name: string;
  url: string;
  relevanceScore: number;
  sectionsUsed: string[];
  contributionPercentage: number;
}

interface UsageStatistics {
  totalQueries: number;
  documentationSourcesUsed: Record<string, number>;
  averageResponseTime: number;
  cacheHitRate: number;
}
```

### Configuration Schema

```typescript
interface ExtensionConfig {
  indexing: {
    enabled: boolean;
    excludePatterns: string[];
    maxFileSize: number;
    incrementalUpdates: boolean;
    scheduleInterval: 'daily' | 'weekly' | 'monthly';
  };
  
  privacy: {
    mode: 'strict' | 'balanced' | 'permissive';
    encryptionEnabled: boolean;
    dataRetentionDays: number;
    obfuscateFilenames: boolean;
  };
  
  github: {
    enabled: boolean;
    repository: string;
    branch: string;
    syncOnChange: boolean;
    actionsEnabled: boolean;
  };
  
  documentation: {
    autoDiscovery: boolean;
    presets: string[];
    customSources: DocumentationSource[];
    versionMatching: boolean;
  };
  
  ai: {
    model: string;
    maxTokens: number;
    temperature: number;
    showAttribution: boolean;
    trackUsage: boolean;
  };
}
```

## Error Handling

### Error Classification and Handling Strategy

```typescript
enum ErrorType {
  NETWORK_ERROR = 'NETWORK_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  INDEXING_ERROR = 'INDEXING_ERROR',
  ENCRYPTION_ERROR = 'ENCRYPTION_ERROR',
  GITHUB_SYNC_ERROR = 'GITHUB_SYNC_ERROR',
  AI_SERVICE_ERROR = 'AI_SERVICE_ERROR',
  CONFIGURATION_ERROR = 'CONFIGURATION_ERROR'
}

@Injectable()
export class ErrorHandlingService {
  async handleError(error: ExtensionError): Promise<ErrorResponse> {
    switch (error.type) {
      case ErrorType.NETWORK_ERROR:
        return this.handleNetworkError(error);
      case ErrorType.AUTHENTICATION_ERROR:
        return this.handleAuthError(error);
      case ErrorType.INDEXING_ERROR:
        return this.handleIndexingError(error);
      default:
        return this.handleGenericError(error);
    }
  }

  private async handleNetworkError(error: ExtensionError): Promise<ErrorResponse> {
    // Implement retry logic with exponential backoff
    const retryResult = await this.retryWithBackoff(error.operation, 3);
    if (retryResult.success) {
      return { resolved: true, result: retryResult.data };
    }
    
    return {
      resolved: false,
      message: 'Network connectivity issues. Please check your connection.',
      suggestedActions: ['Check internet connection', 'Try again later', 'Work offline']
    };
  }

  private async handleIndexingError(error: ExtensionError): Promise<ErrorResponse> {
    // Log detailed error information
    await this.logError(error);
    
    // Attempt to recover by re-indexing specific files
    if (error.context?.filePath) {
      await this.reindexFile(error.context.filePath);
    }
    
    return {
      resolved: false,
      message: 'Indexing failed for some files. Continuing with available data.',
      suggestedActions: ['Check file permissions', 'Exclude problematic files', 'Restart indexing']
    };
  }
}
```

## Testing Strategy

### Testing Architecture

```typescript
// Unit Testing
describe('IndexingService', () => {
  let service: IndexingService;
  let mockEmbeddingService: jest.Mocked<EmbeddingService>;
  let mockEncryptionService: jest.Mocked<EncryptionService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        IndexingService,
        { provide: EmbeddingService, useValue: mockEmbeddingService },
        { provide: EncryptionService, useValue: mockEncryptionService }
      ]
    }).compile();

    service = module.get<IndexingService>(IndexingService);
  });

  it('should index eligible files only', async () => {
    const mockFiles = ['src/index.ts', 'node_modules/lib.js', '.git/config'];
    const expectedFiles = ['src/index.ts'];
    
    jest.spyOn(service as any, 'getEligibleFiles').mockResolvedValue(expectedFiles);
    
    const result = await service.indexProject('/test/project');
    
    expect(result.indexedFiles).toEqual(expectedFiles);
  });
});

// Integration Testing
describe('Documentation Auto-Discovery Integration', () => {
  it('should discover and load React documentation for React projects', async () => {
    const mockProject = createMockReactProject();
    const result = await documentationService.autoDiscoverDocumentation(mockProject.path);
    
    expect(result).toContainEqual(
      expect.objectContaining({
        name: 'React',
        url: expect.stringContaining('react.dev'),
        type: 'framework',
        autoDiscovered: true
      })
    );
  });
});

// End-to-End Testing
describe('Complete Workflow E2E', () => {
  it('should complete full indexing and AI assistance workflow', async () => {
    // Setup test project
    const testProject = await setupTestProject();
    
    // Initialize extension
    await extension.initialize();
    
    // Trigger indexing
    await extension.indexProject(testProject.path);
    
    // Test AI assistance
    const response = await extension.processUserQuery(
      'How do I create a React component?',
      testProject.context
    );
    
    expect(response.sourceAttribution).toContain(
      expect.objectContaining({ name: 'React' })
    );
  });
});
```

### Performance Testing

```typescript
describe('Performance Tests', () => {
  it('should index large projects within time limits', async () => {
    const largeProject = createLargeTestProject(1000); // 1000 files
    const startTime = Date.now();
    
    await indexingService.indexProject(largeProject.path);
    
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(15 * 60 * 1000); // 15 minutes
  });

  it('should respond to queries within 2 seconds', async () => {
    const startTime = Date.now();
    
    const response = await aiService.generateResponse(
      'test query',
      mockContext
    );
    
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(2000);
  });
});
```

## Security Considerations

### Data Protection Implementation

```typescript
@Injectable()
export class SecurityService {
  private readonly encryptionKey: string;
  
  constructor() {
    this.encryptionKey = this.generateClientKey();
  }

  async encryptEmbedding(embedding: Embedding): Promise<EncryptedEmbedding> {
    const encryptedData = await this.encrypt(JSON.stringify(embedding.data));
    const obfuscatedPath = this.obfuscateFilePath(embedding.filePath);
    
    return {
      id: embedding.id,
      encryptedData,
      metadata: {
        obfuscatedPath,
        chunkIndex: embedding.chunkIndex,
        tokenCount: embedding.tokenCount,
        language: embedding.language
      },
      createdAt: new Date()
    };
  }

  private async encrypt(data: string): Promise<string> {
    const cipher = crypto.createCipher('aes-256-gcm', this.encryptionKey);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  private obfuscateFilePath(filePath: string): string {
    return crypto.createHash('sha256').update(filePath).digest('hex');
  }

  private generateClientKey(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
```

### Privacy Mode Implementation

```typescript
@Injectable()
export class PrivacyManager {
  async enforcePrivacyMode(mode: PrivacyMode): Promise<void> {
    switch (mode) {
      case 'strict':
        await this.disableExternalTransmission();
        await this.enableLocalOnlyProcessing();
        await this.setDataRetention(0); // No retention
        break;
      
      case 'balanced':
        await this.enableEncryptedTransmission();
        await this.setDataRetention(30); // 30 days
        await this.enableObfuscation();
        break;
      
      case 'permissive':
        await this.enableStandardProcessing();
        await this.setDataRetention(90); // 90 days
        break;
    }
  }

  private async disableExternalTransmission(): Promise<void> {
    // Disable all external API calls
    this.configService.set('ai.externalCalls', false);
    this.configService.set('github.sync', false);
  }
}
```

This comprehensive design document provides a solid foundation for implementing the ClaudeCodeExtension with all the required functionality while maintaining security, performance, and usability standards.