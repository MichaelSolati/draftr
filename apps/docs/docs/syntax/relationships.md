---
id: relationships
title: Relationships and edge topology
sidebar_position: 7
---

# Relationships and edge topology

Draftr parses parent-child indentation and Level 3 invocations into directional relationship edges. These edges generate architecture graphs and enforce structural boundaries.

## Edge types

Draftr extracts seven primary relationship edge types:

| Edge type | Origin object | Target object | Syntax | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `call` | `class`, `ui`, `function`, `event`, `api` | `class`, `function`, `api` | `call method`, `call Class.method`, `call ::function`, `call Api VERB /path` | Direct procedural or service invocation. See [Call targets](#call-targets). |
| `emit` | `class`, `ui` | `event`, `class` | `emit EventName(payload)` | Asynchronous event publishing |
| `dispatch` | `class`, `ui` | `state` | `dispatch Store.action(payload)` | State store mutation or action |
| `query` / `mutate` | `class` | `db` | `query Table.find(args)` | Relational database read or write |
| `render` | `ui` | `ui` | `render ui.ChildComponent` | User interface component composition |
| `inherits` | `class` | `class`, `abstract class` | `extends TargetClass` | Object-oriented class inheritance |
| `implements` | `class` | `interface` | `implements TargetInterface` | Contract fulfillment |

## Handlers

An `event` or an API endpoint names its handlers with indented `call` lines:

```draftr
class MailService
  sendReceipt(order: Order): void

event OrderPlaced(Order)
  call MailService.sendReceipt
```

A handler line must use `call` and must name a method (`Service.method`) or a function (`::function`). `call MailService` or `query Orders.find` under an event or endpoint is a syntax error. An event can have several handlers.

```draftr
function audit(order: Order): void

event OrderPlaced(Order)
  call ::audit
```

## Call targets

A `call` always names what it calls. Every form is an error when the target doesn't exist.

| You write | It calls | Error when |
| :--- | :--- | :--- |
| `call x` | method `x` of the current class | the class has no method `x` |
| `call Class.x` | method `x` of another class | there is no such class, or it has no method `x` |
| `call ::x` | the function `x` | there is no such function |
| `call Api VERB /path` | one endpoint of an API route | there is no such route or endpoint |

```draftr
function formatMoney(value: number): string

api Orders
  POST /orders(item: Item): Order

class Cart
  total(): number

class Checkout
  apply(): number
  run(cart: Cart): void
    call apply
    call Cart.total
    call ::formatMoney

ui Storefront
  call Orders POST /orders
```

A bare `call x` is only valid inside a class method. In a function, a UI component, or a handler, name the target: `call ::x` for a function, `Class.x` for a method. A class can't be called, so `call Cart` is an error.

Name an API route the way you declared it (`Orders`, or `/api/v1/orders` for a route declared by path). Name the endpoint by its verb and path, exactly as written under the route. `call Orders.create` is an error, because an API has no methods.

`emit`, `query`, `mutate`, `dispatch`, and `render` take the name of an entity, matched exactly: `query Orders` needs `db Orders`, and `query orders` needs `db orders`.

Calling the same target twice in one method is valid and draws one edge.

## Structural boundaries

The Draftr linter validates relationships to prevent architectural drift:

* **UI to database boundary:** UI components must not query or mutate database tables directly. UI views must invoke actions through a service class or state slice.
* **Component composition:** When composing UI views using `render`, omit the argument payload. Prop data passing is resolved at implementation time.
