const js = require('@eslint/js');
const tseslint = require('typescript-eslint');
const eslintConfigPrettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  // Files/dirs to skip entirely.
  // app.test.js is a compiled JS artifact of app.test.ts — exclude it.
  // *.config.js files are Node CJS configs that legitimately use require().
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      'prisma/migrations/**',
      'src/tests/app.test.js',
    ],
  },

  // Base JS recommended rules
  js.configs.recommended,

  // TypeScript parser + recommended rules
  ...tseslint.configs.recommended,

  // Disable formatting rules that conflict with Prettier
  eslintConfigPrettier,

  // Project-wide settings
  {
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        module: 'writable',
        require: 'readonly',
        exports: 'writable',
      },
    },
    rules: {
      // Allow `any` — Prisma-generated types and Express middleware make strict typing impractical here
      '@typescript-eslint/no-explicit-any': 'off',
      // Warn on unused vars but ignore underscore-prefixed args (common Express pattern)
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Plain CJS config/script files: allow require() — these are not transpiled
  {
    files: ['**/*.js'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // Test-file overrides: add Jest globals so ESLint doesn't flag them as undefined
  {
    files: ['**/*.test.ts', '**/tests/**/*.ts'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        jest: 'readonly',
        beforeAll: 'readonly',
        beforeEach: 'readonly',
        afterAll: 'readonly',
        afterEach: 'readonly',
      },
    },
  },
);
