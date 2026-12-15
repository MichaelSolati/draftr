---
id: function
title: Function
sidebar_position: 7
---

# Standalone Function (`function`)

Use `function` to define a standalone utility procedure.

## Syntax

```draftr
function calculateTax(amount: number, rate: number): number
```

## Supported Level 2 modifiers
- Standalone functions can use `param` or `return` documentation notes.
- **Visibility:** `public` (default), `private`, `protected`.

## Supported Level 3 verbs
- Functions can invoke `call` and `emit`. A function calls another function with `call ::name`, and a class method with `call Class.method`.

## Calling a function
Call a function with `::`, from a class method, another function, or an event or endpoint handler:

```draftr
function formatMoney(value: number): string

function report(total: number): string
  call ::formatMoney

class Checkout
  run(): void
    call ::formatMoney
```

A function takes no member, so `call ::formatMoney.x` is a syntax error. A function and a class method can share a name: `call formatMoney` calls the method, and `call ::formatMoney` calls the function. See [Call targets](../relationships.md#call-targets).
