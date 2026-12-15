# draftr DSL reference

The outline editor parses plain text indented with 2 spaces per level:

- **Level 1 (0 spaces)**: Root entities (`class`, `abstract class`, `interface`, `type`, `function`, `ui`, `db`, `api`, `event`, `state`).
- **Level 2 (2 spaces)**: Properties, methods, columns, endpoints, bindings, and nested `ui` children.
- **Level 3 (4 spaces)**: Invocations and wiring (`call`, `query`, `mutate`, `dispatch`, `emit`, `render`).

## Names, comments, and generics

- **Comments**: a line starting with `//` is ignored.
- **Names**: keywords are only keywords at the start of a construct, so `state`, `query`, `render`, `get`, `type`, or `function` can name a property, method, parameter, or type (`state: UiState`, `get(url: string): string`, `bundled: function`).
- **Generics**: types accept type arguments, such as `Promise<void>` or `Map<string, User>`.
- **Syntax errors**: a diagnostic names the unexpected token (`Unexpected "?"`). Only the first error in each top-level entity is reported, so fix it and re-check.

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
    query Database.findByEmail(creds)
    emit UserLoggedIn(creds)
  private hashPassword(raw: string): string

function calculateTax(amount: number): number
```

Supported logic syntax:

- **Keywords**: `class Name`, `interface Name`, `abstract class Name`, `type Name`, and `function name(args): ReturnType`.
- **Inheritance and contracts**: `extends BaseClass` and `implements InterfaceA, InterfaceB`.
- **Visibility**: Defaults to `public`; supports `public`, `private`, and `protected` keywords (typing `+ `, `- `, or `# ` at line start in the editor expands to the keyword).
- **Optional and union types**: Supports `?` on optional properties and `|` for union types (for example, `status: "active" | "inactive"`).
- **Level 3 verbs**: `call`, `query`, `mutate`, `dispatch`, `emit`, and `render`. Any other word, including `calls`, `invokes`, and `->`, is a syntax error.

## UI components and composition

Use indented child `ui` declarations for single-owner sub-views and `render ui.ComponentName` for shared reusable components:

```draftr
ui Button

ui LoginForm
  prop title: string
  emit submit: void
  bind AuthService
  ui FormFields
    bind AuthService
  render ui.Button

ui SignupForm
  render ui.Button
```

Supported UI syntax:

- **Keyword**: `ui ComponentName`.
- **Single-owner nesting**: Indent a child `ui` declaration 2 spaces to nest it inside its parent container on the canvas.
- **Shared composition**: Use `render ui.ComponentName` to draw a `renders` edge to a shared component.
- **Bindings and contracts**: Use `bind ServiceName`, `prop name: type`, and `emit eventName: payload`.

## Database tables and constraints

Declare relational tables with `db` and prefix column modifiers:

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

- **Keyword**: `db TableName`.
- **Prefix modifiers**: `pk`, `fk`, `unique`, `nullable`, `index`, and `default`.
- **Foreign keys**: Reference the target table and column directly as `TargetTable.column`.

## REST API routes

Declare route groups with `api` and name each endpoint's handler with an indented `call Service.method` (the method is required):

```draftr
api /api/v1/orders
  POST /checkout(OrderPayload): OrderResponse
    call OrderService.checkout
  GET /list(): Order[]
  GET /{id}(string): Order
    call OrderService.findOrder
```

Supported API syntax:

- **Keyword**: `api /path/prefix`.
- **Calling an endpoint**: Another entity calls it with `call Api VERB /path`, for example `call Orders POST /orders`. A bare `call Orders` or `call Orders.create` is an error.
- **HTTP verbs**: `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`.
- **Path parameters**: Wrap the name in braces: `/{id}` or `/{userId}/orders/{orderId}`. The `:id` form is not supported. Paths can also contain `.`, `~`, `%`, and `@` (`/stickers.json`, `/@v2.3.1/names.csv`).

## Events

Declare event payloads and target handlers with `event`, and emit them from service methods:

```draftr
event UserRegistered(UserEvent)
  call UserService.sendWelcome

class UserService
  register(user: User): void
    emit UserRegistered(user)
```

Supported event syntax:

- **Keyword**: `event EventName(PayloadType)`, with one indented `call TargetService.handlerMethod` or `call ::function` per handler (the method is required for a class).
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

## Call targets

- `call x` in a class method calls method `x` of that class. `call Class.x` calls another class's method. `call ::x` calls a function. `call Api VERB /path` calls an API endpoint.
- A bare `call x` is an error outside a class method. A class can't be called, so `call Cart` is an error. A function takes no member, so `call ::x.y` is a syntax error.
- `emit`, `query`, `mutate`, `dispatch`, and `render` take an entity name matched exactly, including case.
- Every target must exist. A missing class, method, function, or endpoint is an error.
