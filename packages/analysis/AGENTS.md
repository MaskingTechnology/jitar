# @jitar/analysis

This file extends the root [`AGENTS.md`](../../AGENTS.md) with information specific to the analysis package.

## Purpose

This package provides application analysis tools for the Jitar runtime. It offers two complementary approaches to analyzing JavaScript code:

- **Reflector** — Runtime reflection (modules, classes, functions, objects, and instances)
- **Parser** — Static code parsing (modules, statements, imports, exports, variables, functions, and classes)

Both tools return the same model: a normalized outline of a module, tailored to the Jitar runtime. It uses ECMAScript (and ESTree) names where the concept is the same; see [Glossary](#glossary) for the deliberate differences.

## Exports

All exports come from `src/index.ts` (single entry point `./dist/index.js`).

| Exported Symbol | Type | Description |
|-----------------|------|-------------|
| `ESStatement` | abstract class | Base class for all module statements |
| `ESDeclaration` | type | `ESVariable \| ESFunction \| ESClass`, a named statement that declares module names |
| `ESInitializer` | type | `ESExpression \| ESFunction \| ESClass`, the value of a variable, field, parameter or binding element |
| `ESVariable` | class | Variable declaration (`const`, `let`, `var`) with a single binding |
| `ESFunction` | class | Function declaration or expression |
| `ESArrowFunction` | class | Arrow function (always an expression) |
| `ESGeneratorFunction` | class | Generator function |
| `ESParameter` | class | Function parameter (binding element) |
| `ESClass` | class | Class declaration or expression with its `elements` |
| `ESClassElement` | abstract class | Base class for class elements, named by their `key` |
| `ESField` | class | Class field |
| `ESConstructor` | class | Class constructor |
| `ESMethod` | class | Class method |
| `ESGeneratorMethod` | class | Class generator method |
| `ESGetter` | class | Class getter |
| `ESSetter` | class | Class setter |
| `ESStaticBlock` | class | Class static initialization block |
| `ESBindingPattern` | type | `ESBindingIdentifier \| ESArrayBindingPattern \| ESObjectBindingPattern \| ESBindingRest`, discriminated by `kind` |
| `ESBindingIdentifier` | class | Binding to a single name |
| `ESArrayBindingPattern` | class | Array destructuring (`[a, b = 1, ...rest]`) |
| `ESObjectBindingPattern` | class | Object destructuring (`{ a, b: c, ...rest }`) |
| `ESBindingProperty` | class | Property of an object binding: a `key` and the `value` element it's bound to |
| `ESBindingRest` | class | Rest element or property (`...rest`, `...[a, b]`) |
| `ESBindingElement` | class | Binding with optional initializer (base of `ESParameter`) |
| `ESBlock` | class | Block (function or class element body), opaque code |
| `ESExpression` | class | Expression, opaque code |
| `ESImport` | class | Import declaration with its specifiers |
| `ESImportSpecifier` | class | Imported binding: `kind` (`named`, `default`, `namespace`), `imported` and `local` name |
| `ESDynamicImport` | class | Dynamic import (`import('module')`) with the code that uses its result |
| `ESExport` | class | Export list (`export { ... } [from]`, `export * [as name] from`) |
| `ESExportSpecifier` | class | Exported binding: `kind` (`named`, `namespace`), `local` and `exported` name |
| `ESModule` | class | Module-level container with statements |
| `Reflector` | class | Reflects on runtime objects to create models |
| `Parser` | class | Parses JavaScript code into models |

`Lexer`, the parsers in `static/parsers`, `TokenClassifier`, `ClassMerger`, the token definitions, the kind definitions (`VariableKinds`, `ImportKinds`, `ExportKinds`, `BindingKinds` and their types), the token models, the error classes, and the type aliases `ObjectBindingProperty` and `RestArgument` are exported from the sub-folder index files only and are **not** part of the public package API.

## Dependencies

This package has no dependencies (neither monorepo nor external).

## Package structure

```
src/
├── index.ts                    ← Main entry point — re-exports from model, dynamic, static
├── model/                      ← Model classes and types, one file per model (ES*.ts)
│   ├── ESModule.ts             ← Module-level container with statements
│   ├── ESDeclaration.ts        ← Declaration union type
│   ├── ESInitializer.ts        ← Initializer union type
│   ├── ESBindingPattern.ts     ← Binding union type
│   ├── ...                     ← Remaining model classes
│   ├── definitions/            ← Kind definitions (VariableKinds, ImportKinds, ExportKinds, BindingKinds)
│   └── index.ts
├── dynamic/                    ← Runtime reflection tools
│   ├── Reflector.ts            ← Reflect on runtime objects to create models
│   ├── ClassMerger.ts          ← Merge class hierarchies for inheritance
│   └── index.ts
└── static/                     ← Static code analysis tools
    ├── Parser.ts               ← Public parse API (facade over the parsers)
    ├── Lexer.ts                ← Tokenize code into tokens
    ├── parsers/                ← Parsers per grammar area (internal)
    │   ├── ParserContext.ts    ← Creates the parsers and gives them access to each other
    │   ├── StatementParser.ts  ← Statement dispatch (parseAll, parseNext, parseKeyword)
    │   ├── VariableParser.ts   ← var / let / const declarations
    │   ├── BindingParser.ts    ← Binding patterns, initializers and parameters
    │   ├── FunctionParser.ts   ← Functions, generators and arrow functions
    │   ├── ClassParser.ts      ← Classes and class elements
    │   ├── ImportParser.ts     ← Static and dynamic imports
    │   ├── ExportParser.ts     ← Exports, including default export normalization
    │   ├── SpecifierParser.ts  ← Specifier lists and sources, shared by imports and exports
    │   └── CodeParser.ts       ← Opaque code (blocks and expressions)
    ├── utils/
    │   └── TokenClassifier.ts  ← Token predicates shared by the parsers (identifier, value, start and end of expression)
    ├── definitions/            ← Token definitions (Keywords, Dividers, Operators, TokenTypes, etc.)
    ├── errors/                 ← Custom error classes (ExpectedToken, etc.)
    ├── models/                 ← Token, TokenList (with the source, collection navigation and safe token checks), CharList, ItemList
    └── index.ts
```

## Architecture

### Overview

#### Three Layers of Analysis

1. **Lexer (Tokenization)** — Breaks source code into tokens (keywords, literals, operators, etc.)
   - `Lexer.tokenize(code: string): TokenList`
   - Skips whitespace and comments, and marks tokens that follow a newline
   - Every token knows its `start` and `end` (inclusive) position, and the token list keeps the source

2. **Parser (Parsing)** — Consumes tokens and builds models
   - `Parser.parse(code: string): ESModule`
   - `Parser.parseClass(code: string): ESClass`
   - `Parser.parseFunction(code: string): ESFunction` (including arrow functions)
   - `Parser.parseImport/Export/Variable/Statement(code: string): ...`
   - Bodies, expressions and initializers are sliced from the source (`TokenList.slice(first, last)`)
   - `Parser` is a facade; the parsing is split per grammar area in `static/parsers`. The grammar is recursive (a class field can be initialized with a class), so the parsers don't depend on each other directly: `ParserContext` creates them all and every parser receives the context, using it only while parsing
   - Each keyword parser starts after its keyword (the `StatementParser` reads the keyword away)
   - Read ahead with `ItemList.peek(read)` instead of counting steps with `stepBack`; it restores the position, also when reading fails, and keeps inserted tokens
   - Check tokens with `TokenList.currentHasValue` / `nextHasValue` (safe at the end of the list) and `TokenList.expect(value)` (throws `ExpectedToken`), instead of optional chaining and hand-written checks
   - Prefer flat, positive conditions with early returns, and give compound conditions a named predicate (e.g. `#startsArrowFunction`, `#isUsedAsKey`)

3. **Reflector (Reflection)** — Reflects on runtime objects to create models
   - `Reflector.fromModule(module: object, inherit = false): ESModule`
   - `Reflector.fromClass(clazz: Function, inherit = false): ESClass`
   - `Reflector.fromObject(object: object, inherit = true): ESClass`
   - `Reflector.fromFunction(function: Function): ESFunction`
   - Helpers used by `@jitar/serialization`: `getClass`, `getParentClass`, `isClass`, `isClassObject`, `isFunction`, `isFunctionObject`, `createInstance`
   - Function-based classes are reflected by constructing an instance without arguments

#### Model Hierarchy

Statements extend `ESStatement` (abstract):

```
ESStatement (abstract)
├── ESVariable
├── ESFunction
│   ├── ESArrowFunction
│   └── ESGeneratorFunction
├── ESClass
├── ESExpression
├── ESImport
│   └── ESDynamicImport
├── ESExport
└── ESBlock
```

`ESDeclaration` is a type, not a base class: `ESVariable | ESFunction | ESClass`. `ESModule.declarations` only contains variables and named functions and classes; arrow functions and anonymous functions and classes are expressions. All declarations have `identifiers` and `is(identifier)`; functions and classes also have an optional `identifier`.

Bindings form the discriminated union `ESBindingPattern` (switch on `kind`):

```
ESBindingPattern
├── ESBindingIdentifier      kind 'identifier'
├── ESArrayBindingPattern    kind 'array'    elements: ESBindingElement[]
├── ESObjectBindingPattern   kind 'object'   properties: (ESBindingProperty | ESBindingRest)[]
└── ESBindingRest            kind 'rest'     argument: identifier, array or object binding
```

`ESBindingElement` holds a binding and an optional initializer; `ESParameter` extends it. `ESBindingProperty` holds a `key` and the `ESBindingElement` its value is bound to. A rest element of an array or parameter list is an `ESBindingElement` with an `ESBindingRest`.

`ESClass.elements` holds the class elements. They extend `ESClassElement` (abstract), with `key`, `isStatic` and `isPrivate`:

```
ESClassElement (abstract)
├── ESField
├── ESConstructor
├── ESMethod
│   └── ESGeneratorMethod
├── ESGetter
├── ESSetter
└── ESStaticBlock
```

`ESModule`, `ESImportSpecifier` and `ESExportSpecifier` are standalone classes without a base class.

### Glossary

How the model relates to the ECMAScript specification and ESTree.

| Model | ECMAScript / ESTree | Notes |
| --- | --- | --- |
| `ESModule` | Module | Normalized (see Decisions) |
| `ESStatement` | Statement | Base of every module statement |
| `ESDeclaration` | Declaration | Type union; only named module statements |
| `ESInitializer` | Initializer | Type union; functions and classes are models, the rest is opaque code |
| `ESVariable` | LexicalDeclaration / VariableStatement | One binding per model (`let a, b` becomes two); `kind` is `const`, `let` or `var` |
| `ESVariable.identifiers` | BoundNames | |
| `ESFunction` | FunctionDeclaration / FunctionExpression | |
| `ESArrowFunction` | ArrowFunction | |
| `ESGeneratorFunction` | GeneratorDeclaration / GeneratorExpression | |
| `ESParameter` | FormalParameter | |
| `ESBindingElement` | BindingElement | |
| `ESBindingPattern` | BindingPattern (ESTree Pattern) | Includes identifiers and rest elements, as in ESTree |
| `ESBindingIdentifier` | BindingIdentifier | |
| `ESArrayBindingPattern` | ArrayBindingPattern | Holes (`[, b]`) are not modeled |
| `ESObjectBindingPattern` | ObjectBindingPattern | |
| `ESBindingProperty` | BindingProperty | `key`, `value` |
| `ESBindingRest` | BindingRestElement / BindingRestProperty | `argument`; one model for both, as ESTree `RestElement` |
| `ESClass` | ClassDeclaration / ClassExpression | `superClass` (ClassHeritage), `elements` (ClassElementList) |
| `ESClassElement` | ClassElement | `key` (ClassElementName, ESTree `key`), `isStatic`, `isPrivate` (PrivateIdentifier) |
| `ESField` | FieldDefinition | Deliberate: common TypeScript and developer term |
| `ESConstructor`, `ESMethod`, `ESGeneratorMethod`, `ESGetter`, `ESSetter` | MethodDefinition | Split per kind |
| `ESStaticBlock` | ClassStaticBlock | |
| `ESImport` | ImportDeclaration | `from` (ESTree `source`, deliberate: reads naturally in the build) |
| `ESImportSpecifier` | ImportSpecifier / ImportDefaultSpecifier / ImportNamespaceSpecifier | `kind`, `imported`, `local` |
| `ESDynamicImport` | ImportCall | Deliberate: a module dependency for Jitar, so part of `imports` |
| `ESExport` | ExportDeclaration | Deliberate: only the export list form; declarations are exported through a separate `ESExport` |
| `ESExportSpecifier` | ExportSpecifier / ExportAllDeclaration | `kind`, `local`, `exported` |
| `ESExpression` | Expression | Deliberate: opaque code |
| `ESBlock` | Block / FunctionBody | Deliberate: opaque code |

### Decisions

- **A module outline, not an AST**: The model describes the structure of a module (imports, exports, declarations, class elements, parameters) as far as Jitar needs it. Function bodies, expressions and initializers are kept as opaque code (`ESBlock`, `ESExpression`), not as syntax trees. The model is normalized for Jitar: anonymous and value default exports get a generated declaration plus an `export {name as default}`, so the original export form is not preserved. Do not grow the model into a full AST; if Jitar needs to analyze code inside bodies, replace the parser with an existing one and keep this model as a projection on top of it.
- **Opaque code is sliced from the source**: Bodies, expressions and initializers are taken from the original source by token positions, not regenerated from tokens. They keep their exact meaning, formatting and comments; only the module structure (imports, exports, declarations, signatures) is regenerated. Round-trip tests (`static/Parser` → `Round trips`) compile the regenerated code and check its behavior.
- **Structure before names**: Variants are explicit types instead of flags or magic strings (bindings are a union with a `kind`, import and export specifiers have a `kind`, rest is its own binding), so consumers can't miss a case without the compiler noticing.
- **Same model for parsing and reflection**: Both static parsing and runtime reflection produce the same `ES*` model classes, so consumers can treat both results uniformly.
- **Two complementary approaches**: Static parsing (`Parser`) works on source code; runtime reflection (`Reflector`) works on loaded objects.
- **Full model exported**: The model classes are part of the results callers receive, so they are all exported, also the ones no other package uses yet. Lexing and token internals stay internal.
- **No dependencies**: The package is self-contained.

## Coding Conventions

### Naming Conventions

#### Model Classes
- All model classes and types start with the `ES` prefix (e.g., `ESModule`, `ESClass`, `ESBindingPattern`)
- Abstract base classes also use the `ES` prefix (e.g., `ESStatement`, `ESClassElement`)
- Use spec / ESTree names for properties where the concept is the same (`kind`, `elements`, `superClass`, `imported`, `local`, `exported`, `key`, `value`, `argument`); see the [Glossary](#glossary)
- Use `export default class` for the class definition, and `export type { X as default }` for union types

#### Static Analysis Classes
- `Lexer`, `Parser` — core analysis tools
- `<Area>Parser` (e.g. `ClassParser`, `BindingParser`) — internal parsers per grammar area, with `ParserContext` to connect them
- `TokenClassifier` — token predicates shared by the parsers
- `Token`, `TokenList`, `CharList`, `ItemList` — data structures
- Definitions: `Keywords`, `Dividers`, `Operators`, `Lists`, `Groups`, `Scopes`, `Collections`, `Punctuations`, `Literals`, `Booleans`, `Numbers`, `Whitespaces`, `Comments`, `Empties`, `Indicators`, `TokenTypes`

#### Definitions
- Follow `CODING_STANDARDS.md` → Types: a plural `as const` object as default export with a singular derived type (`Keywords` / `Keyword`), in a file named after the object
- `is*` helpers (e.g. `isKeyword`) are named exports next to the definition
- Compare with definition values (`ImportKinds.NAMED`, `Keywords.VAR`), never with raw strings

#### Dynamic Analysis Classes
- `Reflector` — runtime reflection tool
- `ClassMerger` — merges class hierarchies

#### Error Classes
- Use `export default class` extending `Error`
- Prefix error names with `Expected` or `Unexpected` (e.g., `ExpectedToken`, `UnexpectedKeyword`)

#### Type Exports
- Use `export type` for type-only exports in index files
- Re-export definitions with their derived type (e.g., `export { default as VariableKinds, type VariableKind }`)

#### Test Fixtures
- Name fixture files as `*.fixture.ts`
- Export fixtures as named constants (e.g., `export const CLASSES = { ... }`)

### Export Patterns

#### Index Files
Re-export all public types and classes using `export { default as ClassName } from './ClassName'`:

```ts
export { default as ESModule } from './ESModule';
export { default as Parser } from './Parser';
export type { default as ESDeclaration } from './ESDeclaration';
export { default as VariableKinds, type VariableKind } from './definitions/VariableKinds';
```

#### Main Entry Point (`src/index.ts`)
Group related exports together:

```ts
export type { ESBindingPattern, ESDeclaration, ESInitializer } from './model';
export { ESVariable, ESFunction, ESClass, ... } from './model';
export { Reflector } from './dynamic';
export { Parser } from './static';
```

### Import Conventions

- Import from within the monorepo using workspace aliases (`@jitar/...`)
- Import sibling package modules using relative paths (e.g., `../model`, `../../src/static`)
- Use `import type` for type-only imports to avoid runtime overhead

## Writing Model Classes

Models are plain, mutable data objects: they use public fields instead of `#private` fields with getters. This is a deliberate exception to `CODING_STANDARDS.md` → Classes, because callers adjust models in place (for example `@jitar/build` rewrites `from` and `specifiers` of imports and exports, and `Reflector` names members after their export key).

Every model class must:

1. Use `export default class`
2. Have a `clone()` method returning a deep copy of the instance
3. Have a `toString()` method; statements (`ESStatement` subclasses) take a `terminate` argument that controls the trailing semicolon
4. Use getters for computed or filtering accessors (e.g., `get identifiers()`, `get fields()`)

Example (`src/model/ESField.ts`):

```ts
export default class ESField extends ESClassElement
{
    initializer: ESInitializer | undefined;

    constructor(key: string, isStatic: boolean, isPrivate: boolean, initializer: ESInitializer | undefined)
    {
        super(key, isStatic, isPrivate);
        
        this.initializer = initializer;
    }

    clone(): ESField
    {
        const initializer = this.initializer?.clone();

        return new ESField(this.key, this.isStatic, this.isPrivate, initializer);
    }

    toString(): string
    {
        const prefix = this.isStatic ? 'static ' : '';
        const hash = this.isPrivate ? '#' : '';
        const initializer = this.initializer !== undefined ? `=${this.initializer.toString(false)}` : '';

        // Always terminate, because initializers ending with '}' (objects, functions) don't terminate themselves
        return `${prefix}${hash}${this.key}${initializer};`;
    }
}
```

## Error Handling

The static analysis tools throw custom error classes:

- `ExpectedToken(value, position)` — Expected a specific token at a position
- `UnexpectedToken(value, position)` — Unexpected token found at a position
- `ExpectedKeyword(keyword, position)` — Expected a specific keyword at a position
- `UnexpectedKeyword(keyword, position)` — Unexpected keyword found at a position
- `UnexpectedParseResult(expected)` — Parser returned an unexpected type (for example `an initializer`); this message has no position

## Known Limitations (Parser)

The parser has the following known limitations:

1. **Computed element names** — Class elements with a computed name (e.g., `*[Symbol.iterator]()`, `[key]() {}`) are not supported. Named elements (static, async, private, generator) are supported.

2. **Computed property destructuring** — Destructuring with a computed key (e.g., `const { [key]: value } = obj`) is not supported. String and number keys are kept as written, including quotes.

3. **Array holes** — Holes in array destructuring (e.g., `const [, b] = arr`) are not modeled.

4. **Code inside bodies is opaque** — Imports, declarations and dynamic imports inside function bodies, expressions and initializers are not analyzed, so `@jitar/build` doesn't rewrite their locations.

5. **Normalized output** — The regenerated module keeps the code of bodies, expressions and initializers as written, but the structure is regenerated: multiple declarators become separate declarations, value and anonymous default exports get a generated name (`$_EXPORT_<start>_<end>`), and exports are written as export lists.

## Writing Tests

Follow the `write-test` skill (file layout, folder-prefixed describe names such as `'static/Parser'`, Arrange/Act/Assert blocks, fixtures). Package-specific notes:

- Tests live in `test/dynamic`, `test/model` and `test/static`, with fixtures in a `fixtures` folder next to the specs
- Parser fixtures are code strings; model fixtures are model instances
- Assert the model type of parse results with `toBeInstanceOf` before checking their properties
- Code that the build writes to disk must stay valid: add regenerated code that is easy to break to `ROUND_TRIPS` (`test/static/fixtures/roundTrips.fixture.ts`)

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
