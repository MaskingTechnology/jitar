
const Empties =
{
    UNDEFINED: undefined,
    NULL: null,
    STRING: ''
} as const;

type Empty = typeof Empties[keyof typeof Empties];

// Identifiers that represent nothing
const NOTHING_VALUES: string[] = ['null', 'undefined'];

const EMPTY_VALUES: unknown[] = Object.values(Empties);

function isEmpty(value: unknown): boolean
{
    return EMPTY_VALUES.includes(value);
}

function isNothing(value: string): boolean
{
    return NOTHING_VALUES.includes(value);
}

export default Empties;
export type { Empty };
export { isEmpty, isNothing };
