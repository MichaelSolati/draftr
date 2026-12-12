# @draftr/theme

`@draftr/theme` provides centralized design tokens, CodeMirror syntax highlighting extensions, and Prism themes for draftr, a declarative architecture specification language.

## Installation

Install `@draftr/theme` using your preferred package manager:

```sh
npm install @draftr/theme
```

## Get started

### Use CodeMirror syntax and editor themes

Configure a CodeMirror editor with draftr syntax highlighting and design themes:

```ts
import {EditorState} from '@codemirror/state';
import {EditorView} from '@codemirror/view';
import {
  draftr,
  getDraftrEditorTheme,
  getDraftrHighlightStyle,
} from '@draftr/theme';

const state = EditorState.create({
  doc: 'class UserService\n  public login(): boolean',
  extensions: [
    draftr(),
    getDraftrEditorTheme('dark'),
    getDraftrHighlightStyle('dark'),
  ],
});

const view = new EditorView({
  state,
  parent: document.querySelector('#editor')!,
});
```

### Access centralized design tokens

Import raw design tokens for custom UI components or diagram renderers:

```ts
import {draftrTokens} from '@draftr/theme';

// Access dark or light palette hex values
const objectColor = draftrTokens.dark.object_type;
const verbColor = draftrTokens.dark.verb;
```

### Use Prism themes

Register Prism grammar rules or pass themes to `prism-react-renderer`:

```ts
import {
  draftrDarkPrismTheme,
  draftrLightPrismTheme,
  draftrPrismLanguage,
  getDraftrPrismTheme,
} from '@draftr/theme';

// Pass to prism-react-renderer <Highlight> component
const theme = getDraftrPrismTheme('dark');
```

## What's included

- **Design tokens (`src/tokens.ts`)**: Cohesive semantic palette for object declarations, verbs, modifiers, types, targets, and methods across dark and light modes.
- **CodeMirror integration (`src/codemirror.ts`)**: Lezer-powered `LRLanguage`, `LanguageSupport`, `HighlightStyle`, and base editor theme for interactive drafting canvases.
- **Prism integration (`src/prism.ts`)**: Prism syntax definitions and `prism-react-renderer` theme definitions for documentation and code blocks.

## License

[MIT](https://github.com/MichaelSolati/draftr/blob/main/LICENSE.md)
