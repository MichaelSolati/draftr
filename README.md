# draftr

draftr is a declarative specification language, interactive canvas, and architectural linter for software systems. It helps you design system components, boundaries, and dependencies visually and textually before handing them off to coding agents for implementation.

## Prerequisites

Before contributing to or building draftr, install the following tools:

- **Node.js**: Version 22.0.0 or later (LTS)
- **npm**: Version 10.0.0 or later
- **graphify**: Codebase knowledge graph CLI. draftr uses `graphify` to maintain code relationship graphs for agents and developers. Install it globally:

```sh
uv tool install graphifyy
# or with pipx:
pipx install graphifyy
```

If you do not have `uv` installed, install it first:

```sh
curl -LsSf https://astral.sh/uv/install.sh | sh
```

## Initial setup

To clone and set up the repository:

1. Clone the repository:
   ```sh
   git clone https://github.com/michaelsolati/draftr.git
   cd draftr
   ```

2. Install dependencies:
   ```sh
   npm install
   ```

Running `npm install` automatically installs all workspace dependencies and configures Git hooks.

## Repository structure

draftr is organized as an npm workspace monorepo:

- `packages/`: Core parser/linter (`@draftr/core`), design tokens (`@draftr/theme`), language service (`@draftr/language-service`), and shared React Flow renderer (`@draftr/canvas`)
- `apps/`: Web application (`@draftr/web`), VS Code extension (`draftr`), and Docusaurus documentation site (`@draftr/docs`)
- `skills/`: Universal agent skills and local handoff bridge (`npx skills add MichaelSolati/draftr`)

## Common commands

Run the following commands from the repository root:

- `npm run dev`: Starts the local Vite development server for the web application.
- `npm run docs:dev`: Starts the local Docusaurus development server for the documentation site.
- `npm run docs:build`: Builds the static Docusaurus documentation site.
- `npm run build`: Builds all packages and applications across the monorepo.
- `npm test`: Runs Vitest across all workspaces.
- `npm run lint`: Runs TypeScript type checking, GTS linter, and syncpack dependency consistency checks.
- `npm run fix`: Auto-fixes GTS style and formats package.json manifests via syncpack.
- `npm run bump`: Increments semantic versions across monorepo packages using bumpp.
- `npm run changelog`: Generates CHANGELOG.md from Conventional Commits.
- `npm run dupes`: Scans code for duplicate clones using JSCPD.
- `npm run graphify`: Re-indexes the codebase knowledge graph.

## Release workflow

Automated releases run through [`.github/workflows/release.yml`](.github/workflows/release.yml) via manual `workflow_dispatch` on `main`:

1. Open the **Actions** tab, select **Release**, and choose a `patch`, `minor`, or `major` bump.
2. The `prepare` job runs `lint`, `dupes`, and `coverage`, bumps all manifests with `bumpp`, updates `CHANGELOG.md`, builds the monorepo, packages `draftr-X.Y.Z.vsix` and `draftr-skill-vX.Y.Z.zip`, and runs an npm publish dry-run.
3. The workflow then publishes `MichaelSolati.draftr` to the VS Code Marketplace and `@draftr/*` to npm via OIDC trusted publishing, deploys the web app to `/` and docs to `/docs/` via GitHub Pages (**Settings → Pages → Source: GitHub Actions**), and only commits/tags `vX.Y.Z` and creates the GitHub Release after every deploy succeeds.

Continuous integration runs on every pull request and push to `main` via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## License

draftr is open-source software licensed under the [MIT License](LICENSE.md).

