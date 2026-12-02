
const Booleans =
{
    TRUE: 'true',
    FALSE: 'false'
} as const;

type BooleanValue = typeof Booleans[keyof typeof Booleans];

const BOOLEAN_VALUES: string[] = Object.values(Booleans);

function isBoolean(value: string): boolean
{
    return BOOLEAN_VALUES.includes(value);
}

export default Booleans;
export type { BooleanValue };
export { isBoolean };
