---
id: polymorphism
title: Polymorphism and contracts
sidebar_position: 6
---

# Polymorphism and contracts

Draftr supports object-oriented inheritance and interface contracts with compile-time architectural linting.

## Keywords and usage

* **`abstract class <name>`:** Declares an uninstantiable base service.
* **`interface <name>`:** Declares a structural contract containing required method and property signatures.
* **`extends <super_class>`:** Establishes class inheritance between a child class and a base class.
* **`implements <interface_1>, <interface_2>`:** Establishes contract fulfillment between a class and one or more interfaces.

```draftr
interface Repository
  public findById(id: string): object
  public save(item: object): void

abstract class BaseService
  public log(msg: string): void

class SqlService extends BaseService implements Repository
  public findById(id: string): object
  public save(item: object): void
```

## Architectural linting

The Draftr linter validates inheritance hierarchies and contracts automatically:

1. **Circular inheritance (`circular-inheritance`):** Flags an error for circular inheritance loops (for example, where `A extends B` and `B extends A`).
2. **Missing superclass (`missing-superclass`):** Flags an error if an `extends` clause references an undeclared class.
3. **Missing interface (`missing-interface`):** Flags an error if an `implements` clause references an undeclared interface.
4. **Missing contract method (`missing-contract-method`):** Warns if an implementing class omits a method that the interface declares.
