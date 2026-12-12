
import Punctuations from './Punctuations';

const Lists =
{
    OPEN: Punctuations.LEFT_BRACKET,
    CLOSE: Punctuations.RIGHT_BRACKET
} as const;

type List = typeof Lists[keyof typeof Lists];

function isList(value: string): boolean
{
    return value === Lists.OPEN || value === Lists.CLOSE;
}

export default Lists;
export type { List };
export { isList };
