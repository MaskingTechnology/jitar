# @jitar/validation

Extends the root [`AGENTS.md`](../../AGENTS.md). Read [`ARCHITECTURE.md`](./ARCHITECTURE.md) before changing `Validator` or the scheme types: it holds the consumers, scheme model, validation flow and design decisions.

## Constraints

- **Stable error messages**: the formats below are user-facing (shown by `@jitar/configuration`, sent as `400` bodies by `@jitar/http`) and asserted exactly in tests. Keep them as they are.
- **Browser-safe**: the package is bundled into `jitar/client` through `@jitar/http`, so use only APIs available in both browsers and Node.js (such as `URL`).
- **No dependencies**: add a workspace dependency only when the source actually imports it.
- **Always strict**: unknown fields are rejected, also in nested groups. A lenient option needs explicit instruction.
- **Narrow public surface**: `src/index.ts` exports only `Validator`, `ValidationScheme` and `ValidationResult`; the field types (`FieldValidation`, `GroupValidation`, …) stay in `src/types/ValidationScheme.ts`.

## Error messages

| Scenario | Message |
|---|---|
| Root data is not a plain object | `Data is not an object` |
| Missing required field | `Field '<key>' is required` |
| Wrong type — string | `Field '<key>' is not a string` |
| Wrong type — integer | `Field '<key>' is not an integer` |
| Wrong type — real | `Field '<key>' is not a real number` |
| Number below its `minimum` | `Field '<key>' is less than <minimum>` |
| Number above its `maximum` | `Field '<key>' is greater than <maximum>` |
| Wrong type — boolean | `Field '<key>' is not a boolean` |
| Not an absolute http(s) URL | `Field '<key>' is not a valid URL` |
| Wrong type — group | `Field '<key>' is not an object` |
| Wrong type — list | `Field '<key>' is not a list` |
| Unknown field | `Unknown field '<key>'` |
| Invalid enum value | `Field '<key>' is not one of: <options>` (joined with `, `) |

Bounds are inclusive and only checked when the type is valid, so a wrong type reports only the type error. `<key>` is the dot-composed path (`group.field`, `list.1`); list items reuse their item type's message. Missing means `undefined` only: `null` fails the type check, also for optional fields and list items. List items are always required.

## Testing

- One spec, `test/Validator.spec.ts`: `describe('Validator')` → `describe('.validate(data, scheme)')` → one `describe` per value type (`'String values'`, `'Group values'`, `'Unknown fields'`, …).
- One shared `const validator = new Validator();` at the top of the spec (it is stateless).
- Fixtures from `./fixtures`: `VALIDATION_SCHEMES`, `DATA.<TYPE>.<CASE>` (e.g. `DATA.STRING.VALID`), `VALUES.MESSAGES`.
- Rejections assert the full error list with `toEqual([...])`, so extra errors fail. Acceptances assert only `result.valid`; the empty error list is checked once, in `'Valid results'`.
- Per type, cover: valid value accepted, wrong type rejected, missing required value rejected. Also cover optional values, composed keys in groups and lists, collecting all errors, and unknown fields.
