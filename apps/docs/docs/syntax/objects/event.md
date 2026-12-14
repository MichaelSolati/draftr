---
id: event
title: Event
sidebar_position: 5
---

# Event (`event`)

Use `event` to declare an asynchronous domain event or pub/sub messaging topic.

## Syntax

```draftr
event OrderPlaced(OrderPayload)
  call MailService.sendReceipt
  call AuditService.record
```

Each `call` under an event names a handler and must include a method (`Service.method`).

## Supported Level 2 modifiers
- Events do not support Level 2 members.

## Supported Level 3 verbs
- Events are targeted by the `emit` verb.
- `call Service.method` under an event registers a handler. It is the only verb an event accepts.
