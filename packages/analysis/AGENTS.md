# @jitar/analysis

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the analysis package.

## Purpose

This package provides application analysis tools for the Jitar runtime. It offers two complementary approaches to analyzing JavaScript/TypeScript code:

- **Reflector** — Runtime reflection (modules, classes, functions, objects, and instances)
- **Parser** — Static code parsing (modules, statements, imports, exports, variables, functions, and classes)

Both tools return models based on the ECMAScript specification, tailored to the Jitar runtime.

## Exports

All exports come from `src/index.ts` (single entry point `./dist/index.js`).

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `ESStatement` | abstract class | Base class for all statements |
| `ESDeclaration` | abstract class | Base class for variable, function, and class declarations |
| `ESVariable` | class | Variable declarations (`const`, `let`, `var`) |
| `ESFunction` | class | Regular function model |
| `ESArrowFunction` | class | Arrow function model |
| `ESGeneratorFunction` | class | Generator function model |
| `ESParameter` | class | Function parameter (binding element) |
| `ESClass` | class | Class model with members (fields, methods, getters, setters) |
| `ESClassMember` | abstract class | Base class for class members |
| `ESField` | class | Class field |
| `ESConstructor` | class | Class constructor |
| `ESMethod` | class | Class method |
| `ESGeneratorMethod` | class | Class generator method |
| `ESGetter` | class | Class getter |
| `ESSetter` | class | Class setter |
| `ESStaticBlock` | class | Class static initialization block |
| `ESBinding` | abstract class | Base class for bindings |
| `ESIdentifierBinding` | class | Identifier binding |
| `ESArrayBinding` | class | Array destructuring binding |
| `ESObjectBinding` | class | Object destructuring binding |
| `ESPropertyBinding` | class | Property binding within an object binding |
| `ESBindingElement` | class | Binding with optional initializer (base of `ESParameter`) |
| `ESBlock` | class | Block statement |
| `ESExpression` | class | Expression model (reconstructible code) |
| `ESImport` | class | Import statement |
| `ESDynamicImport` | class | Dynamic import statement (`import(...)`), with the code that uses its result |
| `ESExport` | class | Export statement |
| `ESModule` | class | Module-level container with statements |
| `ESModuleMember` | class | Imported / exported member with identifier and optional alias |
| `Reflector` | class | Reflects on runtime objects to create ES models |
| `Parser` | class | Parses JavaScript/TypeScript code into ES models |

`Lexer`, `Coder`, `ClassMerger`, the token definitions, the token models, the error classes, and the type aliases `ClassVisibility`, `ClassLocation` and `VariableType` are exported from the sub-folder index files only and are **not** part of the public package API.

## Dependencies

This package has no dependencies (neither monorepo nor external).

## Package structure

```
src/
├── index.ts                    ← Main entry point — re-exports from model, dynamic, static
├── model/                      ← ECMAScript-based model classes (29 classes)
│   ├── ESModule.ts             ← Module-level container with statements
│   ├── ESClass.ts              ← Class model with members (fields, methods, getters, setters)
│   ├── ESClassMember.ts        ← Abstract base for class members
│   ├── ESVariable.ts           ← Variable declarations (const, let, var)
│   ├── ESFunction.ts           ← Function models (regular, arrow, generator)
│   ├── ESBinding.ts            ← Binding models (identifier, array, object)
│   ├── ESExport.ts             ← Export statements
│   ├── ESImport.ts             ← Import statements
│   ├── ESExpression.ts         ← Expression model (reconstructible code)
│   ├── ...                     ← Remaining model classes
│   └── index.ts
├── dynamic/                    ← Runtime reflection tools
│   ├── Reflector.ts            ← Reflect on runtime objects to create ES models
│   ├── ClassMerger.ts          ← Merge class hierarchies for inheritance
│   └── index.ts
└── static/                     ← Static code analysis tools
    ├── Parser.ts               ← Parse JavaScript/TypeScript code into ES models
    ├── Lexer.ts                ← Tokenize code into tokens
    ├── Coder.ts                ← Reconstruct code from models
    ├── definitions/            ← Token definitions (keywords, dividers, operators, etc.)
    ├── errors/                 ← Custom error classes (ExpectedToken, etc.)
    ├── models/                 ← Token, TokenList, CharList, ItemList
    └── index.ts
```

## Architecture

### Overview

#### Three Layers of Analysis

1. **Lexer (Tokenization)** — Breaks source code into tokens (keywords, literals, operators, etc.)
   - `Lexer.tokenize(code: string): TokenList`
   - Skips whitespace and comments
   - Handles numbers, strings, regex, operators, keywords

2. **Parser (Parsing)** — Consumes tokens and builds ES model trees
   - `Parser.parse(code: string): ESModule`
   - `Parser.parseClass(code: string): ESClass`
   - `Parser.parseFunction(code: string): ESFunction`
   - `Parser.parseImport/Export/Variable/Statement(code: string): ...`

3. **Reflector (Reflection)** — Reflects on runtime objects to create ES models
   - `Reflector.fromModule(module: object): ESModule`
   - `Reflector.fromClass(clazz: Function): ESClass`
   - `Reflector.fromObject(object: object): ESClass`
   - `Reflector.fromFunction(function: Function): ESFunction`

#### Model Hierarchy

All model classes follow a consistent pattern:

```
ESStatement (abstract)
├── ESDeclaration (abstract)
│   ├── ESVariable
│   ├── ESFunction
│   │   ├── ESArrowFunction
│   │   └── ESGeneratorFunction
│   └── ESClass
├── ESExpression
├── ESImport
│   └── ESDynamicImport
├── ESExport
└── ESBlock
```

Bindings extend `ESBinding` (abstract):

```
ESBinding (abstract)
├── ESIdentifierBinding
├── ESPropertyBinding
├── ESArrayBinding
└── ESObjectBinding
```

`ESParameter` extends `ESBindingElement`. `ESModule`, `ESModuleMember` and `ESBindingElement` are standalone classes without a base class.

Class members extend `ESClassMember` (abstract):

```
ESClassMember (abstract)
├── ESField
├── ESConstructor
├── ESMethod
│   └── ESGeneratorMethod
├── ESGetter
├── ESSetter
└── ESStaticBlock
```

### Decisions

- **ECMAScript-based models**: Both static parsing and runtime reflection produce the same `ES*` model classes, so consumers can treat both results uniformly.
- **Two complementary approaches**: Static parsing (`Parser`) works on source code; runtime reflection (`Reflector`) works on loaded objects.
- **Minimal public API**: Only the model classes, `Reflector` and `Parser` are exported from the package entry point; lexing, code reconstruction and token internals stay internal.
- **No dependencies**: The package is self-contained.

## Coding Conventions

### Naming Conventions

#### Model Classes
- All model classes start with the `ES` prefix (e.g., `ESModule`, `ESClass`, `ESVariable`)
- Abstract base classes also use the `ES` prefix (e.g., `ESStatement`, `ESClassMember`)
- Use `export default class` for the class definition

#### Static Analysis Classes
- `Lexer`, `Parser`, `Coder` — core analysis tools
- `Token`, `TokenList`, `CharList`, `ItemList` — data structures
- Definition types: `Keyword`, `Divider`, `Operator`, `List`, `Group`, `Scope`, `Punctuation`, `Literal`, `Boolean`, `Number`, `Whitespace`, `Comment`, `Empty`, `Indicator`, `TokenType`

#### Dynamic Analysis Classes
- `Reflector` — runtime reflection tool
- `ClassMerger` — merges class hierarchies

#### Error Classes
- Use `export default class` extending `Error`
- Prefix error names with `Expected` or `Unexpected` (e.g., `ExpectedToken`, `UnexpectedKeyword`)

#### Type Exports
- Use `export type` for type-only exports in index files
- Re-export types with custom names when needed (e.g., `export type { Visibility as ClassVisibility }`)

#### Test Fixtures
- Name fixture files as `*.fixture.ts`
- Export fixtures as named constants (e.g., `export const CLASSES = { ... }`)

### Export Patterns

#### Index Files
Re-export all public types and classes using `export { default as ClassName } from './ClassName'`:

```ts
export { default as ESModule } from './ESModule';
export { default as Parser } from './Parser';
export type { Visibility as ClassVisibility } from './ESClassMember';
```

#### Main Entry Point (`src/index.ts`)
Group related exports together:

```ts
export { ESBinding, ESVariable, ESFunction, ESClass, ... } from './model';
export { Reflector } from './dynamic';
export { Parser } from './static';
```

### Import Conventions

- Import from within the monorepo using workspace aliases (`@jitar/...`)
- Import sibling package modules using relative paths (e.g., `../model`, `../../src/static`)
- Use `import type` for type-only imports to avoid runtime overhead

## Writing Model Classes

Every model class must:

1. Use `export default class`
2. Have a `clone()` method returning a deep copy of the instance
3. Have a `toString()` method:
   - `toString()` — returns the full string representation
   - `toString(terminate: boolean)` — controls whether to add semicolons
4. Use the `#` prefix for private fields and methods
5. Use public readonly properties for read-only accessors
6. Use getter properties for computed/filtering accessors (e.g., `get fields()`, `get methods()`)

Example:

```ts
export default class ESField extends ESClassMember
{
    initializer: ESExpression | undefined;

    constructor(identifier: string, visibility: Visibility, location: Location, initializer: ESExpression | undefined)
    {
        super(identifier, visibility, location);
        this.initializer = initializer;
    }

    clone(): ESField
    {
        return new ESField(
            this.identifier,
            this.visibility,
            this.location,
            this.initializer?.clone()
        );
    }

    toString(): string
    {
        const initializer = this.initializer !== undefined ? ` = ${this.initializer.toString(true)}` : '';
        const accessModifier = this.visibility === 'public' ? 'public ' : '';
        const staticKeyword = this.location === 'static' ? 'static ' : '';

        return `${staticKeyword}${accessModifier}field ${this.identifier}${initializer};`;
    }
}
```

## Error Handling

The static analysis tools throw custom error classes:

- `ExpectedToken(value, position)` — Expected a specific token at a position
- `UnexpectedToken(value, position)` — Unexpected token found at a position
- `ExpectedKeyword(keyword, position)` — Expected a specific keyword at a position
- `UnexpectedKeyword(keyword, position)` — Unexpected keyword found at a position
- `UnexpectedParseResult(expected)` — Parser returned an unexpected type

All errors include descriptive messages with position information.

## Known Limitations (Parser)

The parser has the following known limitations:

1. **Generator methods as object properties** — Dynamic property generators (e.g., `*[Symbol.iterator]()`) are not supported. Named generator methods (static, async, private, instance) are supported.

2. **Dynamic property destructuring** — Dynamic property destructuring (e.g., `const { [key]: value } = obj`) is not yet supported.

## Writing Tests

### Test File Structure
- Name test files as `*.spec.ts`
- Place tests in `test/<category>/` directories matching source structure (`test/dynamic`, `test/model`, `test/static`)
- Use vitest: `import { describe, expect, it } from 'vitest'`

### Test Organization
- Use `describe('ClassName')` for class-level tests
- Use `describe('.methodName(params)')` for method-level tests
- Use `it('should <behavior>')` for individual test cases

### Test Patterns
- Create shared instances at the top of the describe block (e.g., `const parser = new Parser();`)
- Use fixtures imported from `./fixtures` for test data
- Assert on both the instance type (`toBeInstanceOf`) and property values (`toEqual`, `toHaveLength`)

Example:

```ts
import { describe, expect, it } from 'vitest';
import { Parser } from '../../src/static';
import { CLASSES } from './fixtures';

const parser = new Parser();

describe('Parser', () =>
{
    describe('.parseClass(code)', () =>
    {
        it('should parse a class with fields and methods', () =>
        {
            const parsed = parser.parseClass(CLASSES.BASIC);
            expect(parsed).toBeInstanceOf(ESClass);
            expect(parsed.identifier).toEqual('MyClass');
            expect(parsed.fields).toHaveLength(2);
            expect(parsed.methods).toHaveLength(1);
        });
    });
});
```

## Commands

| Command | Description |
|---------|-------------|
| `npm run build` | Build the package (`tsc -p tsconfig.json`) |
| `npm run lint` | Lint the package (must pass before merging) |
| `npm run test` | Run all tests (`vitest run`) |
| `npm run test-coverage` | Run tests with coverage report |
| `npm run clean` | Remove `dist/` directory |

Always run `npm run lint` after modifying TypeScript files. A full monorepo build (`npm run build:all`) must pass before merging or publishing.

## MCP Usage

Read the root [`AGENTS.md`](../../AGENTS.md) for more information.
