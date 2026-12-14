# Writing draftr specs

Run the `check` command from `SKILL.md` after every draft. Syntax is in `dsl-reference.md`.

## Layout

- Declare every entity at the top level, then add members indented 2 spaces.
- Declare interfaces, base classes, tables, and UI components before the things that reference them.
- Keep one concern per entity. Put UI, services, and tables in separate entities and connect them with `binds`, `query`, `mutate`, `emit`, and `render`.

## Fixing common findings

| `check` finding | Fix |
| :--- | :--- |
| `Unexpected "x"` or `Syntax error` at a line | The named token is where parsing failed, and only the first error per top-level entity is reported, so fix it and re-run. Check indentation (2 spaces) and that the line starts with a keyword from `dsl-reference.md`. |
| `ui-db-leak` | A UI component touches a table. Route the access through a service class or state slice. |
| `missing-interface` / `missing-superclass` / `missing-contract-method` | Declare the interface or superclass, or add the missing methods to the class. |
| `missing-target-*` | Declare the target entity, or correct the name in the invocation. |
| `missing-fk-table-*` | Declare the referenced table and column, or fix the `fk` target. |
| `circular-inheritance` | Remove the `extends` loop. |
| `cycle-*` | Break the circular call chain, for example with an event or an interface. |
| Error on a route path | Path parameters are `{id}`, not `:id`: write `GET /{id}(): Book`. |
| Error on a `#` line | Comments start with `//`. |

See the full rule list at https://michaelsolati.github.io/draftr/docs/reference/linter-rules.
