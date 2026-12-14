module.exports = {
  extends: [
    '../../.eslintrc.cjs',
  ],
  parserOptions: {
    project: [
      './tsconfig.json',
    ],
  },
  ignorePatterns: [
    'dist',
    'coverage',
    'src/grammar/parser.js',
    'src/grammar/parser.terms.js',
    '*.config.ts',
  ],
};
