# draftr DSL reference

The outline editor parses plain text indented with 2 spaces per level:

- **Level 1 (0 spaces)**: Root entities (`class`, `abstract class`, `interface`, `type`, `function`, `ui`, `db`, `api`, `event`, `state`).
- **Level 2 (2 spaces)**: Properties, methods, columns, endpoints, bindings, and nested `ui` children.
- **Level 3 (4 spaces)**: Invocations and wiring (`call`, `query`, `mutate`, `dispatch`, `emit`, `->`).

## Logic, services, and polymorphism

Declare classes, interfaces, abstract classes, types, and standalone functions at Level 1:

```draftr
interface Repository
  findById(id: string): object
  save(item: object): void

abstract class BaseService
  log(msg: string): void

class AuthService extends BaseService implements Repository
  token: string
  login(creds: Credentials): Session
    call Database.query(creds.email)
    emit UserLoggedIn(creds.email)
  private hashPassword(raw: string): string

function calculateTax(amount: number): number
```

Supported logic syntax:

- **Keywords**: `class Name`, `interface Name`, `abstract class Name`, `type Name`, and `function name(args): ReturnType`.
- **Inheritance and contracts**: `extends BaseClass` and `implements InterfaceA, InterfaceB`.
- **Visibility**: Defaults to `public`; supports `public`, `private`, and `protected` keywords (typing `+ `, `- `, or `# ` at line start in the editor expands to the keyword).
- **Optional and union types**: Supports `?` on optional properties and `|` for union types (for example, `status: "active" | "inactive"`).
- **Level 3 verbs**: `call` or `calls`, `query`, `mutate`, `dispatch`, `emit`, and `->`.

## UI components and composition

Use indented child `ui` declarations for single-owner sub-views and `render ui.ComponentName` for shared reusable components:

```draftr
ui Button

ui LoginForm
  prop title: string
  emit submit: void
  binds AuthService
  ui FormFields
    binds AuthService
  render ui.Button

ui SignupForm
  render ui.Button
```

Supported UI syntax:

- **Keyword**: `ui ComponentName`.
- **Single-owner nesting**: Indent a child `ui` declaration 2 spaces to nest it inside its parent container on the canvas.
- **Shared composition**: Use `render ui.ComponentName` to draw a `renders` edge to a shared component.
- **Bindings and contracts**: Use `binds ServiceName`, `prop name: type`, and `emit eventName: payload`.

## Database tables and constraints

Declare relational tables with `db` (or `table`) and prefix column modifiers:

```draftr
db Users
  pk id: uuid
  unique email: string
  nullable nickname?: string

db Orders
  pk id: uuid
  fk user_id: Users.id
  default status: string
```

Supported database syntax:

- **Keyword**: `db TableName` or `table TableName`.
- **Prefix modifiers**: `pk`, `fk`, `unique`, `nullable`, `index`, and `default`.
- **Foreign keys**: Reference the target table and column directly as `TargetTable.column`.

## REST API routes

Declare route groups with `api` and link HTTP endpoints to backend handlers with `->`:

```draftr
api /api/v1/orders
  POST /checkout(OrderPayload): OrderResponse -> OrderService.checkout
  GET /list(): Order[]
```

Supported API syntax:

- **Keyword**: `api /path/prefix`.
- **HTTP verbs**: `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`.

## Events

Declare event payloads and target handlers with `event`, and emit them from service methods:

```draftr
event UserRegistered(UserEvent) -> UserService.sendWelcome

class UserService
  register(user: User): void
    emit UserRegistered(user.id)
```

Supported event syntax:

- **Keyword**: `event EventName(PayloadType) -> TargetService.handlerMethod`.
- **Emission**: Inside a method, `emit EventName` links the method to the event.

## Client state slices

Declare client state stores with plain fields, computed getters, and actions:

```draftr
state CartStore
  items: CartItem[]
  get total: number
  action addItem(item: CartItem): void
  action reset(): void
```

Supported state syntax:

- **Keyword**: `state StoreName`.
- **Members**: Plain state fields, computed accessors (`get`), and mutating actions (`action`).
