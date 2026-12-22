// @ts-check

import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import jestPlugin from 'eslint-plugin-jest';
import securityPlugin from 'eslint-plugin-security';
import prettierConfig from 'eslint-config-prettier';

export default defineConfig(
  {
    // config with just ignores is the replacement for `.eslintignore`
    ignores: ['**/build/**', '**/dist/**', 'node_modules/', 'coverage/', 'bin/', './jest.config.ts'],
  },
  {
    files: ['**/*.{js,ts}'],
    extends: [js.configs.recommended, securityPlugin.configs.recommended, tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'no-console': 'error',
      'security/detect-object-injection': 'off',

      /* Preset overrides */
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }], // custom underscore ignoring logic
    },
  },
  {
    files: ['**/logger.ts'],
    rules: {
      // Known TS/Winston dual-import false positive at new transports.Console()
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    // Mongoose's type definitions declare `class NativeDate extends globalThis.Date {}` for Date/timestamp paths,
    // causing false positives when assigning standard `Date` instances in models and services.
    files: ['**/*.model.ts', '**/*.schema.ts', '**/*.service.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    // disable type-aware linting on JS files
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // enable jest rules on test files
    files: ['tests/**', '**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
    extends: [jestPlugin.configs['flat/recommended']],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/unbound-method': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
      'security/detect-unsafe-regex': 'off',
      'jest/expect-expect': [
        'off',
        {
          assertFunctionNames: ['expect', 'request.**.expect'],
        },
      ],
    },
  },
  prettierConfig, //disable formatting rules in ESLint configuration
);
