# @draftr/language-service

`@draftr/language-service` provides editor-agnostic language intelligence utilities for draftr, including context-aware autocomplete suggestions, entity reference extraction, raw declaration snippet slicing, and Lezer-backed semantic token classification.

## Installation

Install `@draftr/language-service` using your preferred package manager:

```sh
npm install @draftr/language-service
```

## Get started

### Compute autocomplete suggestions

Use `suggestCompletions` (or `getActiveTokenInfo` and `getAutocompleteSuggestions`) to generate context-aware completion candidates at any cursor offset:

```ts
import {parseOutline} from '@draftr/core';
import {suggestCompletions} from '@draftr/language-service';

const outline = `class OrderService
  public checkout(): boolean

ui CheckoutForm
  calls `;

const parsed = parseOutline(outline);
const suggestions = suggestCompletions(outline, outline.length, {
  id: 'checkout-project',
  name: 'Checkout Project',
  rawOutlineText: outline,
  ...parsed,
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

console.log(suggestions);
```

### Extract referenced entities and raw snippets

Use `extractReferencedItems` and `extractEntityRawSnippet` to inspect entity relationships and retrieve verbatim declaration blocks:

```ts
import {
  extractEntityRawSnippet,
  extractReferencedItems,
} from '@draftr/language-service';

const outline = `class OrderService extends BaseService implements Auditable
  public createOrder(user: UserRecord): OrderRecord
    calls PaymentGateway.charge
    emit OrderCreated
`;

const snippet = extractEntityRawSnippet(outline, 'OrderService');
const references = extractReferencedItems(snippet ?? '');

console.log(snippet);
console.log(references);
```

### Generate semantic tokens

Use `getSemanticTokens` and `SEMANTIC_TOKEN_TYPES` to classify syntax nodes into line-ordered semantic tokens for IDE highlighters such as VS Code:

```ts
import {getSemanticTokens, SEMANTIC_TOKEN_TYPES} from '@draftr/language-service';

const tokens = getSemanticTokens('class UserService\n  public login(): boolean');
for (const token of tokens) {
  console.log(
    `Line ${token.line}:${token.startChar} (${token.length}) -> ${SEMANTIC_TOKEN_TYPES[token.tokenType]}`
  );
}
```

## What's included

- **Autocomplete engine (`src/autocomplete.ts`)**: Analyzes the Lezer syntax tree around the cursor (`getActiveTokenInfo`) and suggests context-appropriate keywords (`DSL_KEYWORDS`), primitive types (`COMMON_TYPES`), visibility shortcuts, and project classes, methods, properties, tables, columns, and UI components (`getAutocompleteSuggestions`, `suggestCompletions`).
- **Entity reference and snippet extractor (`src/references.ts`)**: Walks Lezer parse trees to collect referenced classes, methods, tables, and events (`extractReferencedItems`) and slices verbatim entity declaration blocks from raw outline documents (`extractEntityRawSnippet`).
- **Semantic token classifier (`src/semantic-tokens.ts`)**: Maps Lezer AST nodes to non-overlapping, line-sorted semantic tokens (`getSemanticTokens`, `SEMANTIC_TOKEN_TYPES`) for IDE semantic highlighting providers.
- **Language service types (`src/types.ts`)**: Shared TypeScript interfaces (`AutocompleteItem`, `ActiveTokenInfo`, `ReferencedItem`, `SemanticToken`).

## License

[MIT](https://github.com/MichaelSolati/draftr/blob/main/LICENSE.md)
