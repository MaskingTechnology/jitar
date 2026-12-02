
import Punctuations from './Punctuations';

const Groups =
{
    OPEN: Punctuations.LEFT_PARENTHESIS,
    CLOSE: Punctuations.RIGHT_PARENTHESIS
} as const;

type Group = typeof Groups[keyof typeof Groups];

function isGroup(value: string): boolean
{
    return value === Groups.OPEN || value === Groups.CLOSE;
}

export default Groups;
export type { Group };
export { isGroup };
