# `@draftr/docs` Agent Guidelines

This workspace builds the official documentation site for draftr using Docusaurus 3.10.

- **Structure**:
  - `docs/syntax/`: Language syntax and specification pages.
  - `docs/tooling/`: Web app, VS Code extension, and universal agent skill guides.
  - `docs/reference/`: Quick reference (imported from `skills/draftr/references/dsl-reference.md`), formal grammar, and linter rule catalogs.
- **Rules**:
  - Synchronize syntax docs whenever `@draftr/core` grammar or linter rules change.
  - Keep `skills/draftr/references/dsl-reference.md` as the single source for the quick reference imported by `docs/reference/quick-reference.mdx`.
  - Verify builds with `npm run build --workspace=@draftr/docs` (`onBrokenLinks: 'throw'`) and run `npm test` to validate every `draftr` code block against `parseOutline()`.
