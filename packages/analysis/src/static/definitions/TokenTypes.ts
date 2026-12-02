
const TokenTypes =
{
    BOOLEAN: 'boolean',
    COMMENT: 'comment',
    DIVIDER: 'divider',
    GROUP: 'group',
    IDENTIFIER: 'identifier',
    KEYWORD: 'keyword',
    LIST: 'list',
    LITERAL: 'literal',
    NOTHING: 'nothing',
    NUMBER: 'number',
    OPERATOR: 'operator',
    INDICATOR: 'indicator',
    REGEX: 'regex',
    SCOPE: 'scope',
    WHITESPACE: 'whitespace',
    NONE: 'none'
} as const;

type TokenType = typeof TokenTypes[keyof typeof TokenTypes];

export default TokenTypes;
export type { TokenType };
