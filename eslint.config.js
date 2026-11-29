import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist', 'node_modules'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node, __APP_VERSION__: 'readonly', __APP_BUILD_TIME__: 'readonly' },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // Components used only in JSX start with a capital letter.
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', ignoreRestSiblings: true }],
    },
  },
  {
    // Requirement: no direct localStorage access inside UI code.
    files: ['src/pages/**', 'src/components/**', 'src/layouts/**', 'src/routes/**'],
    rules: {
      'no-restricted-globals': ['error', {
        name: 'localStorage',
        message: 'Use a service in src/services instead of localStorage in UI code.',
      }],
      'no-restricted-properties': ['error', {
        object: 'window',
        property: 'localStorage',
        message: 'Use a service in src/services instead of localStorage in UI code.',
      }],
    },
  },
];
