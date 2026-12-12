module.exports = {
  extends: ['../../.eslintrc.cjs'],
  parserOptions: {
    tsconfigRootDir: __dirname,
    project: ['./tsconfig.json'],
  },
  ignorePatterns: ['.docusaurus', 'build', 'docusaurus.config.ts', 'sidebars.ts'],
};
