
const Literals =
{
    SINGLE: '\'',
    DOUBLE: '"',
    BACKTICK: '`'
} as const;

type Literal = typeof Literals[keyof typeof Literals];

const LITERAL_VALUES: string[] = Object.values(Literals);

function isLiteral(value: string): boolean
{
    return LITERAL_VALUES.includes(value);
}

export default Literals;
export type { Literal };
export { isLiteral };
