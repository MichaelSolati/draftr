# Implementing a draftr spec

Run `inspect` on the checked spec first. Its `connections` list (`invokes`, `binds`, `render`, `inherits`, `implements`, `foreignKey`, `emits`, `query`, `mutate`) shows what depends on what.

## Entity to code

| Spec | Build |
| :--- | :--- |
| `interface`, `type` | An interface or type in the target language. Create these first; other code depends on them. |
| `class`, `abstract class` | A class or module with the declared members, visibility, `extends`, and `implements`. Keep method signatures exactly as declared. |
| `function` | A standalone function with the declared signature. |
| `db` | A migration plus a model. `pk`, `unique`, `index`, `nullable`, and `default` become constraints. `fk col: Table.col` becomes a foreign key to that table and column. |
| `api` | One route per verb and path. A `{id}` path parameter becomes the framework's route-param syntax (`:id` in Express, `{id}` in FastAPI). The route validates input, calls the handler named by the `call` under the route, and returns the declared type. |
| `event` | A named payload type, an emitter, and a handler registered for each `call` under the event. Keep the event as its own boundary: the emitting method publishes it and doesn't call the handler directly. |
| `ui` | A component with the declared `prop`s and emitted events. Nested `ui` is a child owned by the parent. `render ui.X` reuses a shared component. `binds` is the service or state the component reads. |
| `state` | A store with the declared fields, `get` selectors, and `action`s. |

## Build order

1. Interfaces, types, and event payloads.
2. Tables and models, referenced tables first.
3. Services and functions. Implement `query`, `mutate`, `call`, and `emit` lines from the spec's method bodies.
4. Event handlers and API routes that call the services.
5. State stores, then UI components that bind to them.

## When the spec doesn't add up

Specs can be consistent by the checker's rules and still be incomplete: a `mutate Carts.insert(sku)` on a table with no `sku` column, a route whose request type has no matching entity, a handler with no declared method. Don't paper over it with a guess, because the guess becomes behavior nobody reviewed.

1. Name the inconsistency to the user in one sentence.
2. Propose the smallest spec change (for example, a `CartItems` table).
3. If the user can't reply, make that change in the spec, re-run `check`, and say so in your summary.
4. Implement against the corrected spec.

## Stay faithful to the spec

- Don't add layers the spec doesn't show. A UI component that reaches a table directly is the `ui-db-leak` error; route it through a service.
- A `call` in the spec means that call exists in the code, with that target.
- Write tests for each declared method and route. Use the spec's names so the mapping is easy to audit.
- Finish by comparing: every entity, member, and connection in `inspect` has code, and the code has nothing structural the spec lacks.
