
import Punctuations from './Punctuations';

const Scopes =
{
    OPEN: Punctuations.LEFT_BRACE,
    CLOSE: Punctuations.RIGHT_BRACE
} as const;

type Scope = typeof Scopes[keyof typeof Scopes];

function isScope(value: string): boolean
{
    return value === Scopes.OPEN || value === Scopes.CLOSE;
}

export default Scopes;
export type { Scope };
export { isScope };
