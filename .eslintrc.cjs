module.exports = {
  extends: [
    './node_modules/gts/',
  ],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: [
      './tsconfig.json',
    ],
  },
  plugins: ['simple-import-sort'],
  rules: {
    // Import sorting and file extensions
    'simple-import-sort/imports': 'error',
    'simple-import-sort/exports': 'error',
    'n/file-extension-in-import': [
      'error',
      'always',
      {
        '.js': 'never',
        '.jsx': 'never',
        '.ts': 'never',
        '.tsx': 'never',
      },
    ],
    // GTS noisy node rules off
    'n/no-extraneous-import': 'off',
    'n/no-unpublished-import': 'off',
    'n/no-unsupported-features/es-builtins': 'off',
    'n/no-unsupported-features/node-builtins': 'off',
  },
  overrides: [
    {
      files: ['skills/**/*.js'],
      rules: {
        'n/no-process-exit': 'off',
        'n/shebang': 'off',
      },
    },
  ],
};
