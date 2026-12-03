
import Punctuations from './Punctuations';

const Dividers =
{
    SCOPE: Punctuations.COLON,
    SEPARATOR: Punctuations.COMMA,
    TERMINATOR: Punctuations.SEMICOLON
} as const;

type Divider = typeof Dividers[keyof typeof Dividers];

const DIVIDER_VALUES: string[] = Object.values(Dividers);

function isDivider(value: string): boolean
{
    return DIVIDER_VALUES.includes(value);
}

export default Dividers;
export type { Divider };
export { isDivider };
