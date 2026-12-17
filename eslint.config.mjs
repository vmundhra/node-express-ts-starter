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
    plugins: {
      jest: jestPlugin,
      security: securityPlugin,
    },
  },
  {
    files: ['**/*.{js,ts}'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'no-console': 'error',
      'func-names': 'off',
      'no-underscore-dangle': 'off',
      'consistent-return': 'off',
      'jest/expect-expect': 'off',
      'security/detect-object-injection': 'off',

      /* Preset overrides */
      '@typescript-eslint/explicit-function-return-type': 'warn',
      '@typescript-eslint/explicit-module-boundary-types': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn', // Keep to override 'strict' severity from 'error' to 'warn'
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }], // custom underscore ignoring logic

      // NOTE: @typescript-eslint/no-floating-promises,
      // no-unnecessary-type-assertion, no-inferrable-types,
      // and no-unnecessary-type-arguments are handled
      // by the typeChecked configs above!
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
    files: ['**/*.model.ts', '**/*.schema.ts'], // adjust to match your schema file paths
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
    files: ['test/**', '**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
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
