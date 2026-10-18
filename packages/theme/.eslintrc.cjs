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
    '*.config.ts',
  ],
};
