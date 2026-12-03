
const Keywords =
{
    // Modules
    IMPORT: 'import',
    EXPORT: 'export',
    AS: 'as',
    FROM: 'from',
    DEFAULT: 'default',

    // Declarations
    ASYNC: 'async',
    AWAIT: 'await',
    USING: 'using',
    CONST: 'const',
    LET: 'let',
    VAR: 'var',

    // Functions
    FUNCTION: 'function',
    RETURN: 'return',
    YIELD: 'yield',

    // Classes
    CLASS: 'class',
    CONSTRUCTOR: 'constructor',
    GET: 'get',
    SET: 'set',
    EXTENDS: 'extends',
    STATIC: 'static',
    NEW: 'new',
    THIS: 'this',

    // Iterations
    DO: 'do',
    WHILE: 'while',
    FOR: 'for',
    OF: 'of',
    IN: 'in',
    BREAK: 'break',
    CONTINUE: 'continue',
    
    // Control flow
    IF: 'if',
    ELSE: 'else',
    SWITCH: 'switch',
    CASE: 'case',
    
    // Exceptions
    THROW: 'throw',
    TRY: 'try',
    CATCH: 'catch',
    FINALLY: 'finally',

    // TYPE CHECKING
    TYPEOF: 'typeof',
    INSTANCEOF: 'instanceof'
} as const;

type Keyword = typeof Keywords[keyof typeof Keywords];

const KEYWORD_VALUES: string[] = Object.values(Keywords);

// Keywords that we parse at module level
const ROOT_KEYWORDS: string[] =
[
    Keywords.IMPORT, Keywords.EXPORT,
    Keywords.VAR, Keywords.LET, Keywords.CONST, Keywords.FUNCTION, Keywords.CLASS,
    Keywords.ASYNC
];

// Keywords of things to import / export
const DECLARATION_KEYWORDS: string[] =
[
    Keywords.VAR, Keywords.LET, Keywords.CONST,
    Keywords.FUNCTION, Keywords.CLASS,
    Keywords.USING
];

// Keywords of variable declarations
const VARIABLE_KEYWORDS: string[] =
[
    Keywords.VAR, Keywords.LET, Keywords.CONST,
    Keywords.USING
];

// Keywords that are also valid identifiers
const CONTEXTUAL_KEYWORDS: string[] =
[
    Keywords.AS, Keywords.ASYNC, Keywords.GET, Keywords.SET,
    Keywords.OF, Keywords.YIELD, Keywords.FROM, Keywords.STATIC
];

function isKeyword(value: string): boolean
{
    return KEYWORD_VALUES.includes(value);
}

function isRootKeyword(value: string): boolean
{
    return ROOT_KEYWORDS.includes(value);
}

function isDeclaration(value: string): boolean
{
    return DECLARATION_KEYWORDS.includes(value);
}

function isVariableDeclaration(value: string): boolean
{
    return VARIABLE_KEYWORDS.includes(value);
}

function isContextualKeyword(value: string): boolean
{
    return CONTEXTUAL_KEYWORDS.includes(value);
}

export default Keywords;
export type { Keyword };
export { isKeyword, isRootKeyword, isDeclaration, isVariableDeclaration, isContextualKeyword };
