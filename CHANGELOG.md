## [0.0.3](https://github.com/MichaelSolati/draftr/compare/v0.0.2...v0.0.3) (2026-12-14)

### ⚠ BREAKING CHANGES

* **core:** remove -> in every position, the calls, invokes, and
  binds aliases, and inline verbs after a method signature. Use call,
  bind, and indented Level 3 lines instead. Event and endpoint handlers
  are now indented `call Service.method` lines under the event or
  endpoint; the method is required and call is the only allowed verb.
  readonly and override are modifiers.

### Features

* **cli:** add @draftr/cli for agents and developers ([3a4224a](https://github.com/MichaelSolati/draftr/commit/3a4224af2674466027b63c8a07e88c70160e754d))
* **core:** contextual keywords, handler lines, and clearer diagnostics ([b3d4f7e](https://github.com/MichaelSolati/draftr/commit/b3d4f7e08fe6a6c6b46f6eafe43e6e5313843a3f))
* **skill:** drive the CLI and add writing and implementing guidance ([7888aa8](https://github.com/MichaelSolati/draftr/commit/7888aa8212bf22bffeb9a2af63b16b0be1347fc2))

## [0.0.2](https://github.com/MichaelSolati/draftr/compare/v0.0.1...v0.0.2) (2026-12-12)

### Features

* **release:** add npm OIDC publishing job and align workspace manifests ([eb53423](https://github.com/MichaelSolati/draftr/commit/eb5342306c089df469f1aaa8187294ddee996037))
* **vscode:** set MichaelSolati publisher and add Marketplace OIDC publish ([b1a475d](https://github.com/MichaelSolati/draftr/commit/b1a475da0dc7fb980e466b3137aac099827bb112))
* **web:** add responsive mobile layout, docs links, and auto-generated llms.txt ([6089586](https://github.com/MichaelSolati/draftr/commit/6089586b7c3b2485e0f52f19e57025ff063f062d))
* **web:** display release version badge in web app and docs UI ([d741c4f](https://github.com/MichaelSolati/draftr/commit/d741c4fdf88494d97f0d74a5ce39fb0a10c38392))

### Bug Fixes

* **release:** generate single-release notes in temp dir and drop tracked RELEASE_NOTES.md ([20e1b98](https://github.com/MichaelSolati/draftr/commit/20e1b98f105ec2fa9ce25876d27501608ce9d867))
* **release:** rename vscode extension to draftr and gate GitHub release ([feee469](https://github.com/MichaelSolati/draftr/commit/feee4698c02d4e6b61b0fc36c3e20ce4c9c19961))
* **release:** run bumpp execute hook via function instead of shell string ([a802b73](https://github.com/MichaelSolati/draftr/commit/a802b73a0dda93bf0173c695033fdeb4058a4967))

## 0.0.1 (2026-12-12)

### Features

* **core:** implement architectural linter rules and leak diagnostics ([70b42da](https://github.com/MichaelSolati/draftr/commit/70b42dabfcdde0460475434c068964fc8aa20eb2))
* **core:** implement architecture ast schema, lezer grammar, and outline parser ([5f00069](https://github.com/MichaelSolati/draftr/commit/5f0006915b4c11bce12f42222e60dc3ed2142bc2))
* **core:** implement mermaid class and flow diagram exporter ([4aff905](https://github.com/MichaelSolati/draftr/commit/4aff9052fd3fbde93302cdc4f64f9c2ededdf8ed))
* **language-service:** implement autocomplete, hover, and symbols ([65690b7](https://github.com/MichaelSolati/draftr/commit/65690b7b40d573633a86f4f168c0f6f4a216b572))
* **skills:** add universal draftr agent skill, handoff bridge, and marketplace manifest ([818d28f](https://github.com/MichaelSolati/draftr/commit/818d28f6b5962303fbb7bfd780a6b39c8c04de21))
* **theme:** implement centralized design tokens and syntax themes ([d651415](https://github.com/MichaelSolati/draftr/commit/d6514156e9af358622932725dbf03bb0e6e194d1))
* **vscode:** implement language providers and definition handlers ([44011f4](https://github.com/MichaelSolati/draftr/commit/44011f44a2d4ece828df47e76e638449099a9f9b))
* **vscode:** implement live architecture diagram webview preview ([b2e46a3](https://github.com/MichaelSolati/draftr/commit/b2e46a3a37fc5b75bef60faeb284a3f484e17f41))
* **vscode:** scaffold extension manifests, syntax definitions, and themes ([601d308](https://github.com/MichaelSolati/draftr/commit/601d30804e16c079c2390ccc842eb49e0cc9dcdf))
* **vscode:** wire up vs code extension activation lifecycle ([ac485bb](https://github.com/MichaelSolati/draftr/commit/ac485bbb2a0dab4d17daf8bfbfd729f3a4c2a221))
* **web:** implement codemirror editor with draftr syntax and chips ([8cd24ab](https://github.com/MichaelSolati/draftr/commit/8cd24ab4208560571348eadd7d63e8236b6c0fff))
* **web:** implement custom node components and interactive xyflow canvas ([4d18d2b](https://github.com/MichaelSolati/draftr/commit/4d18d2b715fa40be89042d617d81ed8fa813ad05))
* **web:** implement dagre auto-layout engine and zustand project store ([16405ac](https://github.com/MichaelSolati/draftr/commit/16405ac2234a3d297a4acb4058d1c788b6e6bb78))
* **web:** implement export, project, and agent handoff modals ([f1efb75](https://github.com/MichaelSolati/draftr/commit/f1efb759945993c4dcc0d369fe1492bbb8bf2112))
* **web:** implement indexeddb persistence and theme management ([702346e](https://github.com/MichaelSolati/draftr/commit/702346e6a6b2719f286d986e94ad7904deac9c5b))
* **web:** scaffold vite web application with tailwind css and assets ([5dc6732](https://github.com/MichaelSolati/draftr/commit/5dc6732457fe9028663bf1713224295133eb8b60))
* **web:** wire up web application root and state synchronization ([e16307d](https://github.com/MichaelSolati/draftr/commit/e16307d9a75949ba32a5d903037a1314d78df45a))

### Bug Fixes

* **ci:** build workspace packages before lint and upgrade actions ([ccfca8e](https://github.com/MichaelSolati/draftr/commit/ccfca8e9e9b3ea81043441c15dd5f4dd4b0c9354))
