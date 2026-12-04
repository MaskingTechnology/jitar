# @jitar/validation

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the validation package.

## Purpose

This package provides data validation for the Jitar runtime. It allows developers to define a **validation scheme** that describes the expected structure and types of data, then validate arbitrary data objects against that scheme.

## Used by

| Package | Usage |
|---|---|
| `@jitar/configuration` | Validates the runtime configuration (`jitar.json`) and service configuration files. Errors are shown to users through `RuntimeConfigurationInvalid` and `ServiceConfigurationInvalid`. |
| `@jitar/http` | Validates untrusted HTTP input: worker registration and reports in `HttpServer` (errors are sent back as `400` response bodies), and the gateway's registration response in `HttpRemote`. |

Through `@jitar/http` (`HttpRemote`) this package is bundled into `jitar/client`, so it runs in browsers too.

## Exports

Three items are exported from `src/index.ts`:

| Exported Symbol | Type | Description |
|---|---|---|
| `ValidationScheme` | type | Schema definition for validation rules |
| `ValidationResult` | type | Result of a validation operation |
| `Validator` | class | Core validation engine |

The field types `FieldValidation`, `PrimitiveValidation`, `GroupValidation`, `ListValidation`, `ListItemValidation`, and `EnumValidation` are exported from `src/types/ValidationScheme.ts` but not from the package root.

## Dependencies

None. Add a workspace dependency only when the source actually imports it.

## Package structure

```
src/
├── index.ts                    ← Main entry point — re-exports ValidationScheme, ValidationResult, Validator
├── Validator.ts                ← Core validator — validates data against a scheme
└── types/
    ├── ValidationScheme.ts     ← Scheme type definitions (primitives, groups, lists, enums)
    └── ValidationResult.ts     ← Result type (valid: boolean, errors: string[])
test/
├── Validator.spec.ts           ← Validator tests
└── fixtures/                   ← Test fixtures (schemes, data, messages)
    ├── index.ts
    ├── data.fixture.ts
    ├── validationSchemes.fixture.ts
    └── values.fixture.ts
```

## Architecture

### Overview

The package is organized into four source files plus a test directory.

#### Component Responsibilities

| Component | Responsibility |
|---|---|
| `Validator` | Core validation engine — validates data against a scheme and rejects unknown fields |
| `ValidationScheme` | Type definition for validation schemes — describes expected fields, types, and constraints |
| `ValidationResult` | Type definition for validation results — contains `valid` boolean and `errors` array |

#### Validator Class

The `Validator` class is the central component. It is stateless and takes no constructor arguments:

| Method | Description |
|---|---|
| `validate(data, scheme)` | Validates the given data against the scheme. Returns a `ValidationResult`; never throws. `data` is `unknown`: anything that is not a plain object (`undefined`, `null`, primitives, arrays) gives the single error `Data is not an object`. |

Internal behavior:

- Checks that the root data is a plain object before anything else (same check as for groups).
- Rejects fields present in the data but not defined in the scheme, also in nested groups.
- Supports nested validation for `group` and `list` types via recursive validation.
- Composes dot-notation keys for nested error messages (e.g., `group.integer`).
- All errors are collected (validation does not stop at the first error); `valid` is `true` when the error list is empty.

#### Supported Validation Types

| Type | Description | Validation |
|---|---|---|
| `'string'` | String values | `typeof value === 'string'` |
| `'integer'` | Integer numbers | `typeof value === 'number' && Number.isInteger(value)` |
| `'real'` | Real (floating-point) numbers | `typeof value === 'number'` |
| `'boolean'` | Boolean values | `typeof value === 'boolean'` |
| `'url'` | Absolute `http`/`https` URL strings | `typeof value === 'string'`, parses with the WHATWG `URL` class (`URL.canParse`), and the protocol is `http:` or `https:` |
| `'group'` | Nested object with fields | `typeof value === 'object'`, not `null` and not an array, then recursively validates sub-fields |
| `'list'` | Array of items | `Array.isArray(value)`, then validates each item against `items` scheme; items are always required |
| `'enum'` | Enumerated values | Value must be one of the `options` array |

Each field can optionally have `required: true` to enforce presence. Missing (`undefined`) optional fields are skipped. Only `undefined` counts as missing: `null` is a value, so it fails the type check (e.g. `Field '<key>' is not a string`), also for optional fields and list items.

#### ValidationScheme Type

```typescript
type ValidationScheme = Record<string, FieldValidation>;
```

Where `FieldValidation` is a union of:
- `PrimitiveValidation` — `{ type: 'string' | 'integer' | 'real' | 'boolean' | 'url', required?: boolean }`
- `GroupValidation` — `{ type: 'group', required?: boolean, fields: Record<string, FieldValidation> }`
- `ListValidation` — `{ type: 'list', required?: boolean, items: ListItemValidation }`
- `ListItemValidation` — `{ type: 'string' | 'integer' | 'real' | 'boolean' | 'url' }` (no `required`: list items are always required)
- `EnumValidation` — `{ type: 'enum', required?: boolean, options: readonly unknown[] }` (`as const` arrays are accepted)

All properties are `readonly`; `required` comes from a shared `BaseValidation` type.

#### ValidationResult Type

```typescript
type ValidationResult =
{
    valid: boolean;
    errors: string[];
};
```

### Decisions

- **Always strict**: Unknown fields are always rejected. A lenient mode existed but was removed because nothing used it.
- **Errors as strings**: Validation returns a result with human-readable messages instead of throwing.
- **Stable message formats**: Error message formats are fixed; tests assert exact message strings.
- **Primitive list items only**: `ListValidation.items` is a `ListItemValidation` (a primitive type), so lists of groups/enums are not supported.
- **List items are always required**: an "optional list item" has no clear meaning, so `ListItemValidation` has no `required` flag and an `undefined` item (or a hole in a sparse array) is reported as `Field '<listKey>.<index>' is required`.

## Coding Conventions

### File Organization

- **1 file per logical component** (class or type).
- Shared types live under `src/types/`.
- Index file re-exports all public members.

### Exports

- **Classes**: `export default` (e.g., `export default class Validator`).
- **Types**: `export default` for shared types (e.g., `ValidationResult`), `export type` for type unions (e.g., `FieldValidation`).
- **Index files**: Re-export using `export { default as <Name> }` pattern.

### Private Fields

- Use JavaScript private syntax (`#`) for all private properties and methods.
- Private fields are declared at the top of the class body.

### Naming

- Class names: `PascalCase` (e.g., `Validator`).
- Private fields: `#camelCase`.
- Private methods: `#camelCase` (e.g., `#validateData`, `#validateKeys`, `#composeKey`).
- Type names: `PascalCase` (e.g., `ValidationScheme`, `ValidationResult`).

## Testing Conventions

### Test Structure

- Tests live in `test/` directory.
- Test file is named `Validator.spec.ts`.
- Use `vitest` with `describe`, `it`, `expect`.
- Fixtures live in `test/fixtures/`:
  - `validationSchemes.fixture.ts` (`VALIDATION_SCHEMES`)
  - `data.fixture.ts` (`DATA`, input data grouped per scheme, e.g. `DATA.STRING.VALID`)
  - `values.fixture.ts` (`VALUES.MESSAGES`, expected error message constants)

### Test Organization

- Use `describe('Validator')` for class-level tests, with a nested `describe('.validate(data, scheme)')`.
- Use `describe('Type values')` for type-grouped sub-describes (e.g., 'Valid results', 'Root values', 'String values', 'Integer values', 'Real values', 'Boolean values', 'URL values', 'Optional values', 'Group values', 'List values', 'Enum values', 'Complex values', 'Unknown fields').
- Use `it('should <behavior>')` for individual test cases.
- The validator is stateless, so create it once at the top of the spec file: `const validator = new Validator();`.
- Use fixtures imported from `./fixtures` for schemes, input data and expected error messages.
- Tests that reject data assert the exact error list with `toEqual([...])`, so unexpected extra errors fail the test.
- Tests that accept data assert only `result.valid`. That a valid result has an empty error list is checked once, in the 'Valid results' test.

### Test Coverage

Each validation type should be tested for:
- Accepting a valid value
- Rejecting an invalid value (wrong type)
- Rejecting a missing required value

Additional tests:
- Optional values (undefined and absent values are accepted, present values are still validated)
- Nested/complex group validation, including composed keys (`group.field`, `list.1`)
- Collecting all errors in one result
- Unknown fields (rejected, also in groups)

## Configuration

- Extends root `tsconfig.json` with `rootDir: ./src` and `outDir: ./dist`.
- Package is `private: true` — it is not published independently.
- TypeScript target: `esnext`, module: `esnext`, moduleResolution: `bundler`.
- Test coverage uses the `v8` provider via `vitest.config.ts`.

## Key Implementation Details

### Unknown Fields

Before validating values, the validator checks for fields in the data that are not defined in the scheme. These are reported as `Unknown field '<key>'` errors. This also applies to nested groups.

### Nested Validation

- **Groups**: When a field has `type: 'group'`, the validator recursively validates the nested object against the group's `fields` scheme. Keys are composed with dot notation (e.g., `group.field`).
- **Lists**: When a field has `type: 'list'`, the validator iterates over each array item and validates it against the `items` scheme. Items are always required and indexed (e.g., `list.0`, `list.1`).

### Error Messages

Error messages follow a consistent format:

| Scenario | Message Format |
|---|---|
| Data is not an object (root) | `Data is not an object` |
| Missing required field | `Field '<key>' is required` |
| Wrong type — string | `Field '<key>' is not a string` |
| Wrong type — integer | `Field '<key>' is not an integer` |
| Wrong type — real | `Field '<key>' is not a real number` |
| Wrong type — boolean | `Field '<key>' is not a boolean` |
| Invalid URL | `Field '<key>' is not a valid URL` |
| Wrong type — group | `Field '<key>' is not an object` |
| Wrong type — list | `Field '<key>' is not a list` |
| Unknown field | `Unknown field '<key>'` |
| Invalid list item | `Field '<listKey>.<index>' is not a <type>` (using the item type's message) |
| Invalid enum value | `Field '<key>' is not one of: <options>` (options joined with `, `) |

## Constraints and Important Considerations

- This package is `private: true` — it is never published independently.
- The `Validator` class is the only public class; never expose additional classes without re-exporting them.
- Do not change error message formats — tests assert exact message strings, and the messages are shown to users by `@jitar/configuration` and sent as `400` bodies by `@jitar/http`.
- Reachable from `jitar/client`: the source must stay browser-safe, so do not use Node.js built-ins (only APIs available in both browsers and Node.js, such as `URL`).
- Unknown fields are always rejected; do not add an option to skip that check without explicit instruction.

## Workflow

When working with this package:

1. **Read the source**: Understand the component's role within the package.
2. **Follow naming conventions**: Class names `PascalCase`, `#` for private, `camelCase` for methods.
3. **Use workspace aliases**: Import other Jitar packages via `@jitar/...`, never relative paths across packages.
4. **Export through index files**: Every public class and type must be re-exported via `src/index.ts`.
5. **Write tests**: Create tests that cover valid, invalid, and missing value scenarios for each type.
6. **Run `npm run lint`** after making changes.
7. **Run `npm run test`** to verify all tests pass.
8. **Consult the root `AGENTS.md`** for monorepo-wide conventions (linting configuration, build commands, workspace alias rules).

## Commands

| Command | Script | Description |
|---|---|---|
| `npm run test` | `vitest run` | Run tests |
| `npm run test-coverage` | `vitest run --coverage` | Run tests with coverage |
| `npm run lint` | `eslint` | Lint source files |
| `npm run build` | `tsc -p tsconfig.json` | Compile to `./dist` |
| `npm run clean` | `shx rm -rf dist` | Remove build artifacts |

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
