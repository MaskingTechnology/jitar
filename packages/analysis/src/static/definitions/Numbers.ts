
// Digits per number notation, used to recognize where numbers start and end
const Numbers =
{
    DECIMAL: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    HEXADECIMAL: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'a', 'b', 'c', 'd', 'e', 'f', 'A', 'B', 'C', 'D', 'E', 'F'],
    BINARY: ['0', '1']
} as const;

const DECIMAL_DIGITS: readonly string[] = Numbers.DECIMAL;
const HEXADECIMAL_DIGITS: readonly string[] = Numbers.HEXADECIMAL;
const BINARY_DIGITS: readonly string[] = Numbers.BINARY;

function isNumber(value: string): boolean
{
    return DECIMAL_DIGITS.includes(value);
}

function isHexadecimal(value: string): boolean
{
    return HEXADECIMAL_DIGITS.includes(value);
}

function isBinary(value: string): boolean
{
    return BINARY_DIGITS.includes(value);
}

export default Numbers;
export { isNumber, isHexadecimal, isBinary };
