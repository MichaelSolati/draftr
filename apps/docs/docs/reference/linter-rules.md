---
id: linter-rules
title: Linter diagnostics and rules
sidebar_position: 2
---

# Linter diagnostics and rules

The Draftr architectural linter analyzes the structural graph and warns you about boundary leaks, invalid verb targets, and missing contracts.

The linter runs on the entities that parsed. If the parser reports `diagnostics` (syntax errors), fix those first: a spec that mostly failed to parse can show few or no lint issues.

## Rules index

| Rule id | Severity | Description | Fix |
| :--- | :--- | :--- | :--- |
| `missing-target-<Source>-<Target>` | **Error** | An invocation references an entity, method, function, or endpoint that does not exist. | Declare the target or correct the name. |
| `missing-fk-table-<Table>-<Target>` | **Error** | A foreign key (`fk col: Table.col`) references a table that does not exist. | Declare the target table or correct the reference. |
| `missing-superclass-<Class>-<Superclass>` | **Error** | A class extends a class that does not exist. | Declare the superclass or correct the name. |
| `missing-interface-<Class>-<Interface>` | **Error** | A class implements an interface that does not exist. | Declare the interface or correct the name. |
| `circular-inheritance-<Class>` | **Error** | An inheritance loop exists in an `extends` hierarchy. | Break the loop. |
| `missing-contract-method-<Class>-<Interface>-<Method>` | **Warning** | A class implements an interface but omits a method the interface declares. | Add the missing method to the class. |
| `ui-db-leak-<Component>-<Table>` | **Warning** | A UI component binds directly to a database table. | Route data access through a service class or state slice. |
| `cycle-<A>-<B>` | **Warning** | A circular call chain exists between classes. | Break the cycle, for example by introducing an event or an interface. |
