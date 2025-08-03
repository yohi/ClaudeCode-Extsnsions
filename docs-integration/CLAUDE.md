# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Essential Commands
```bash
# Build TypeScript to JavaScript
npm run build

# Development with watch mode
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm test:watch

# Lint code
npm run lint

# Auto-fix linting issues
npm run lint:fix

# Clean build artifacts
npm run clean

# Run the CLI application
npm start
# or after build:
node dist/cli/index.js
```

### CLI Testing Commands
```bash
# Initialize system with popular frameworks
./dist/cli/index.js init

# Search documentation
./dist/cli/index.js search "react hooks"

# Add custom documentation
./dist/cli/index.js docs add https://docs.example.com

# List all documentation sources
./dist/cli/index.js docs list

# Install prebuilt docs
./dist/cli/index.js docs install react vue angular

# Configuration management
./dist/cli/index.js config show
./dist/cli/index.js config set claudeApiKey "your-key"

# System status
./dist/cli/index.js status
```

## Architecture Overview

This is a documentation integration system that provides Cursor's @Docs-like functionality for ClaudeCode. The architecture follows a layered pattern:

### Core Architecture Layers

**CLI Layer** (`src/cli/`)
- `index.ts`: Main CLI entry point using Commander.js
- `docs.command.ts`: Search and interactive documentation commands
- `management.command.ts`: Document management (add/remove/install)
- `config.command.ts`: Configuration management and interactive setup

**Service Layer** (`src/services/`)
- `document.service.ts`: High-level document management orchestration
- `crawler.service.ts`: Web crawling with Puppeteer/Cheerio for content extraction
- `search.service.ts`: SQLite FTS5-based search with ranking and highlighting

**Data Layer** (`src/models/`)
- `database.ts`: SQLite database manager with WAL mode and migrations
- `document.model.ts`: Document CRUD operations and content management

**Configuration Layer** (`src/config/`)
- `settings.ts`: JSON-based configuration with validation (stored in ~/.claudecode/)
- `defaults.ts`: Prebuilt framework definitions and crawling patterns

### Key Data Flow

1. **Document Addition**: URL → WebCrawler → Content Extraction → Database Storage → Search Indexing
2. **Search**: Query → SQLite FTS5 → Result Ranking → Highlighting → Display
3. **Configuration**: JSON files in ~/.claudecode/ with validation and defaults

### Database Schema

SQLite database stored at `~/.claudecode/docs.db` with these key tables:
- `documents`: Main document metadata
- `document_content`: Page content with embeddings support
- `search_index`: FTS5 virtual table for full-text search
- `settings`: Key-value configuration storage
- `cache`: Temporary data with TTL support

### Type System Architecture

**Core Types** (`src/types/index.ts`):
- `Document`: Main document interface with metadata and content arrays
- `DocumentContent`: Individual page content with extracted elements
- `SearchResult`: Search results with snippets and highlighting
- `DocsSettings`: Configuration interface with validation

**Service Interfaces** (`src/types/services.ts`):
- Interface definitions for all service classes
- Separation between implementation and contract

### Framework Integration

**Prebuilt Frameworks** (defined in `defaults.ts`):
- Frontend: React, Vue, Angular, Svelte
- Meta-frameworks: Next.js, Nuxt.js  
- Backend: Node.js, Express, Fastify
- Tools: TypeScript, Tailwind CSS, Vite, Webpack
- Testing: Jest, Vitest
- Database: Prisma, MongoDB

Each framework has custom crawling patterns and URL structures.

### Configuration Management

Configuration stored in `~/.claudecode/docs-config.json`:
- Cache settings and directory management
- Search configuration and limits
- Crawling timeouts and depth limits
- Claude API integration settings
- Team collaboration settings (future feature)

### Error Handling Strategy

- **Database Errors**: Automatic retry with exponential backoff
- **Crawling Errors**: Graceful degradation with fallback to static content
- **Search Errors**: Fallback to basic text matching
- **Configuration Errors**: Reset to defaults with user notification

## Important Implementation Details

### Database Initialization
The database auto-initializes on first run and creates ~/.claudecode/ directory. The DatabaseManager is a singleton that handles schema migrations.

### Content Extraction Pipeline
1. Puppeteer attempts dynamic content loading
2. Falls back to Axios for static content
3. Cheerio processes HTML to extract headings, code blocks, and links
4. Content is structured and indexed for search

### Search Implementation
Uses SQLite FTS5 with custom ranking based on BM25 algorithm. Results include snippet generation with query highlighting and related content suggestions.

### CLI Command Structure
Commands are organized hierarchically:
- Root commands: `search`, `status`, `init`
- Subcommands: `docs add/list/remove/install`, `config show/set/reset`

Each command class implements specific interfaces and uses dependency injection for services.

### Development Notes

- Always run `npm run build` before testing CLI functionality
- Database file is created automatically in ~/.claudecode/
- Use TypeScript strict mode - all interfaces must be properly typed
- Service classes use singleton pattern through factory functions
- Configuration changes require validation before saving
- Web crawling respects robots.txt by default