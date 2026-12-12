---
id: modifiers
title: Editor tooling macros
sidebar_position: 5
---

# Editor tooling macros

To accelerate writing draftr specifications, both the web editor and the VS Code extension share Space-triggered typing shortcuts from `@draftr/language-service`.

These shortcuts are editor macros, not canonical draftr grammar. The `@draftr/core` parser enforces keyword visibility (`public`, `private`, `protected`, or omitted for `public`) and rejects raw `+`, `-`, or `#` tokens in saved files.

## Supported macros

| Macro | Expands to | Description |
| :--- | :--- | :--- |
| `+ ` | `public ` | Sets member visibility to public. |
| `- ` | `private ` | Sets member visibility to private. |
| `# ` | `protected ` | Sets member visibility to protected. |
| `-> ` | `binds ` (in `ui`) / `call ` (in `class`) | Starts a context-aware binding or invocation statement. |

## Tooling expansion behavior

When you type a shortcut symbol followed by Space at the start of an indented line, the editor immediately replaces the symbol with the canonical keyword.

### What you type

```draftr title="shortcut-input"
class OrderService
  + processCheckout(orderData: object): boolean
    -> PaymentGateway.charge(orderData)
  - validateCart(): void
```

### What the editor saves (canonical syntax)

```draftr
class OrderService
  public processCheckout(orderData: object): boolean
    call PaymentGateway.charge(orderData)
  private validateCart(): void
```
