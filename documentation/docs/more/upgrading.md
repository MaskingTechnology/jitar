---
description: How to upgrade Jitar between versions, with links to the migration guides and changelog.
---

# Upgrading

Jitar is pre-1.0, so minor versions (0.x) can contain breaking changes. Each one comes with a migration guide.

## Steps

1. Read the [changelog](https://github.com/MaskingTechnology/jitar/blob/main/CHANGELOG.md) for the versions between yours and the new one.
2. Follow the migration guide of each minor version you pass, in order.
3. Update `jitar` and `@jitar/plugin-vite` together; they share version numbers.
4. Clean the build output, rebuild and test, also in a distributed setup if you use one in production.

Upgrade all services of a cluster at the same time: services of different versions may not understand each other.

## Migration guides

| From | To | Guide |
|:--|:--|:--|
| 0.13.x | 0.14.0 | [migrate-from-0.13.x-to-0.14.0](https://github.com/MaskingTechnology/jitar/blob/main/migrations/migrate-from-0.13.x-to-0.14.0.md) |
| 0.12.x | 0.13.0 | [migrate-from-0.12.x-to-0.13.0](https://github.com/MaskingTechnology/jitar/blob/main/migrations/migrate-from-0.12.x-to-0.13.0.md) |
| 0.11.x | 0.12.0 | [migrate-from-0.11.x-to-0.12.0](https://github.com/MaskingTechnology/jitar/blob/main/migrations/migrate-from-0.11.x-to-0.12.0.md) |
| 0.10.x | 0.11.0 | [migrate-from-0.10.x-to-0.11.0](https://github.com/MaskingTechnology/jitar/blob/main/migrations/migrate-from-0.10.x-to-0.11.0.md) |
| Older | | [All migration guides](https://github.com/MaskingTechnology/jitar/tree/main/migrations) |
