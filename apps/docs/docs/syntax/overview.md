---
id: overview
title: Syntax flow overview
sidebar_position: 1
---

# Syntax flow overview

Draftr uses a strict, indentation-based 3-level hierarchy to map architectural components, their structural definitions, and their interactions.

## The 3-level hierarchy

1. **Level 1 (0 spaces): Object declarations**
   Declare the root architectural component (such as a class, database table, or UI component).
   *Syntax:*
```draftr-syntax
[object_type] [target]
```
   *Example:*
```draftr
class OrderService
```

2. **Level 2 (2 spaces): Member definitions**
   Define the properties, methods, columns, or routes belonging to the object.
   *Syntax:*
```draftr-syntax
[visibility] [modifier] [name]: [type]
```
   *Example:*
```draftr title="fragment"
public checkout(cartId: string): boolean
```

3. **Level 3 (4 spaces): Invocations and relations**
   Define interactions, such as calling other services, querying databases, emitting events, or composing UI.
   *Syntax:*
```draftr-syntax
[verb] [target].[name]([payload])
```
   *Example:*
```draftr title="fragment"
call PaymentGateway.charge(cartId)
```

## Putting it together

When combined, these three levels form a complete architectural flow:

```draftr
class OrderService
  public checkout(cartId: string): boolean
    query Carts.findById(cartId)
    call PaymentGateway.charge(cartId)
    mutate Orders.insert(cartId)
    emit OrderPlaced(cartId)
```

## Names, comments, and generics

Lines starting with `//` are comments. Keywords such as `state`, `query`, `get`, or `render` only act as keywords at the start of a construct, so you can use them as property, method, parameter, or type names. Types accept generics such as `Promise<void>`.

## Next steps

Explore the dedicated pages for each object type to learn their specific modifiers, allowed verbs, and best practices.
