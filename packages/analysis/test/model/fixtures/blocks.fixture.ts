
import { ESBlock } from '../../../src/model';

const emptyBlock = new ESBlock('{}');
const returnBlock = new ESBlock('{ return a + b; }');

export const BLOCKS =
{
    EMPTY: emptyBlock,
    RETURN: returnBlock
};
