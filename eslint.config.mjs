import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import eslintReact from '@eslint-react/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';

export default defineConfig([
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      importX.flatConfigs.recommended,
      importX.flatConfigs.react,
      jsxA11y.configs.recommended,
      eslintReact.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // React 15 uses the classic JSX runtime, where JSX implicitly references
      // `React`; ESLint does not track that reference. Remove this pattern
      // together with the React upgrade that switches to the automatic runtime.
      'no-unused-vars': ['error', { varsIgnorePattern: '^React$' }],
    },
  },

  // TEMPORARY: the settings below exist only because the current source breaks
  // the recommended rules of the new configs. The lint style Issue fixes the
  // source and removes this whole block.
  {
    files: ['src/unit/const.js', 'src/unit/index.js', 'src/unit/music.js'],
    languageOptions: {
      // These files mix `import` with `module.exports`.
      globals: { module: 'readonly' },
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    rules: {
      'import-x/named': 'off',
      'no-useless-assignment': 'off',
      'jsx-a11y-x/iframe-has-title': 'off',
      '@eslint-react/no-component-will-mount': 'off',
      '@eslint-react/no-component-will-receive-props': 'off',
      '@eslint-react/no-access-state-in-setstate': 'off',
      '@eslint-react/no-unused-class-component-members': 'off',
      '@eslint-react/no-array-index-key': 'off',
      '@eslint-react/dom-no-dangerously-set-innerhtml': 'off',
    },
  },
]);
