// Default configurations and prebuilt document sources

import { DocumentSource, CrawlOptions } from '../types';

export const DEFAULT_CRAWL_OPTIONS: CrawlOptions = {
  maxDepth: 3,
  includePatterns: [
    '**/*.html',
    '**/*.md',
    '**/docs/**',
    '**/documentation/**',
    '**/guide/**',
    '**/tutorial/**',
    '**/api/**'
  ],
  excludePatterns: [
    '**/node_modules/**',
    '**/.git/**',
    '**/dist/**',
    '**/build/**',
    '**/*.min.js',
    '**/*.min.css',
    '**/blog/**',
    '**/news/**',
    '**/changelog/**'
  ],
  followExternalLinks: false,
  extractCodeBlocks: true,
  respectRobotsTxt: true
};

export const PREBUILT_DOCS: Record<string, DocumentSource> = {
  // React
  'react': {
    name: 'React Documentation',
    url: 'https://react.dev',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/learn/**',
        '/reference/**',
        '/blog/**'
      ]
    }
  },
  
  // Vue.js
  'vue': {
    name: 'Vue.js Documentation',
    url: 'https://vuejs.org',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/guide/**',
        '/api/**',
        '/examples/**',
        '/tutorial/**'
      ]
    }
  },
  
  // Angular
  'angular': {
    name: 'Angular Documentation',
    url: 'https://angular.io',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/docs/**',
        '/guide/**',
        '/api/**',
        '/tutorial/**'
      ]
    }
  },
  
  // Next.js
  'nextjs': {
    name: 'Next.js Documentation',
    url: 'https://nextjs.org',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/docs/**',
        '/learn/**'
      ]
    }
  },
  
  // Nuxt.js
  'nuxt': {
    name: 'Nuxt.js Documentation',
    url: 'https://nuxt.com',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/docs/**',
        '/guide/**',
        '/api/**'
      ]
    }
  },
  
  // Svelte
  'svelte': {
    name: 'Svelte Documentation',
    url: 'https://svelte.dev',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**',
        '/tutorial/**'
      ]
    }
  },
  
  // Node.js
  'nodejs': {
    name: 'Node.js Documentation',
    url: 'https://nodejs.org',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**',
        '/api/**'
      ]
    }
  },
  
  // Express.js
  'express': {
    name: 'Express.js Documentation',
    url: 'https://expressjs.com',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/en/**',
        '/guide/**',
        '/api/**'
      ]
    }
  },
  
  // Fastify
  'fastify': {
    name: 'Fastify Documentation',
    url: 'https://fastify.dev',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**'
      ]
    }
  },
  
  // TypeScript
  'typescript': {
    name: 'TypeScript Documentation',
    url: 'https://www.typescriptlang.org',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**',
        '/handbook/**'
      ]
    }
  },
  
  // Tailwind CSS
  'tailwindcss': {
    name: 'Tailwind CSS Documentation',
    url: 'https://tailwindcss.com',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**'
      ]
    }
  },
  
  // Vite
  'vite': {
    name: 'Vite Documentation',
    url: 'https://vitejs.dev',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/guide/**',
        '/config/**'
      ]
    }
  },
  
  // Webpack
  'webpack': {
    name: 'Webpack Documentation',
    url: 'https://webpack.js.org',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/concepts/**',
        '/configuration/**',
        '/guides/**',
        '/api/**'
      ]
    }
  },
  
  // Jest
  'jest': {
    name: 'Jest Documentation',
    url: 'https://jestjs.io',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/docs/**'
      ]
    }
  },
  
  // Vitest
  'vitest': {
    name: 'Vitest Documentation',
    url: 'https://vitest.dev',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 3,
      includePatterns: [
        '/guide/**',
        '/api/**',
        '/config/**'
      ]
    }
  },
  
  // Prisma
  'prisma': {
    name: 'Prisma Documentation',
    url: 'https://www.prisma.io',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/docs/**'
      ]
    }
  },
  
  // MongoDB
  'mongodb': {
    name: 'MongoDB Documentation',
    url: 'https://www.mongodb.com/docs',
    options: {
      ...DEFAULT_CRAWL_OPTIONS,
      maxDepth: 4,
      includePatterns: [
        '/manual/**',
        '/drivers/**'
      ]
    }
  }
};

export const FRAMEWORK_CATEGORIES = {
  'Frontend Frameworks': ['react', 'vue', 'angular', 'svelte'],
  'Meta Frameworks': ['nextjs', 'nuxt'],
  'Backend': ['nodejs', 'express', 'fastify'],
  'Database': ['prisma', 'mongodb'],
  'Build Tools': ['vite', 'webpack'],
  'Testing': ['jest', 'vitest'],
  'Styling': ['tailwindcss'],
  'Languages': ['typescript']
};

export const POPULAR_FRAMEWORKS = [
  'react',
  'vue',
  'angular',
  'nextjs',
  'nodejs',
  'typescript',
  'tailwindcss',
  'vite'
];