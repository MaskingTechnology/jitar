
const Whitespaces =
{
    SPACE: ' ',
    TAB: '\t',
    NEWLINE: '\n',
    CARRIAGE_RETURN: '\r'
} as const;

type Whitespace = typeof Whitespaces[keyof typeof Whitespaces];

const WHITESPACE_VALUES: string[] = Object.values(Whitespaces);

function isWhitespace(value: string): boolean
{
    return WHITESPACE_VALUES.includes(value);
}

function isNewLine(value: string): boolean
{
    return value === Whitespaces.NEWLINE;
}

export default Whitespaces;
export type { Whitespace };
export { isWhitespace, isNewLine };
