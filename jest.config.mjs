import { defineConfig } from 'jest';

export default defineConfig({
  preset: 'ts-jest',
  testEnvironment: 'node',
  testEnvironmentOptions: {
    NODE_ENV: 'test',
  },
  restoreMocks: true,
  coverageDirectory: 'coverage',
  coveragePathIgnorePatterns: ['node_modules', 'src/config', 'src/app.ts', 'tests'],
  coverageReporters: ['text', 'lcov', 'clover', 'html'],
  coverageThreshold: {
    global: {
      branches: 100,
      functions: 100,
      lines: 100,
      statements: 100,
    },
  },
  modulePathIgnorePatterns: ['<rootDir>/dist/'],
  testMatch: ['**/tests/**/*.test.ts'],
  transform: {
    '^.+\\.(ts|tsx|js|jsx|mjs|cjs)$': [
      'ts-jest',
      {
        useESM: false,
        tsconfig: 'tests/tsconfig.json',
      },
    ],
  },
  // Tell Jest to transpile 'jose' out of node_modules
  // Account for pnpm's virtual store directory structure (.pnpm/...)
  transformIgnorePatterns: ['node_modules/(?!\\.pnpm/)(?!jose/)', 'node_modules/\\.pnpm/(?!jose@)'],
});
