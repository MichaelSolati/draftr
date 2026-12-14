---
id: api
title: API Route
sidebar_position: 3
---

# API Route (`api`)

Use `api` to declare REST gateways and routing endpoints.

## Syntax

```draftr
api /api/v1/orders
  POST /create(CreateOrderDto): OrderResponse
    call OrderService.checkout(orderData)
  GET /{id}(): OrderDetails
    call OrderService.getOrder(id)
```

Each `call` under an endpoint names its handler and must include a method (`Service.method`).

## Path parameters

Wrap a path parameter in braces, for example `/{id}`. The braces can appear in any segment and more than once:

```draftr
api /api/v1/users
  GET /{userId}(): User
  GET /{userId}/orders/{orderId}(): Order
```

The `:id` form isn't supported, because `:` already separates a return type from the endpoint.

Paths accept letters, digits, `_`, `-`, `/`, `{`, `}`, `.`, `~`, `%`, and `@`, so `GET /stickers.json(): StickerIndex` and `GET /@v2.3.1/names.csv(): Names` are valid.

## Supported Level 2 modifiers
- HTTP Verbs act as the modifiers: `GET`, `POST`, `PUT`, `PATCH`, `DELETE`.

## Supported Level 3 verbs
- API handlers can invoke the `call` verb to trigger backend service logic.
