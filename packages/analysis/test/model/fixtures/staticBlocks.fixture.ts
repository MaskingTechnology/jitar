
import { ESBlock, ESStaticBlock } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';

const emptyStaticBlock = new ESStaticBlock(BLOCKS.EMPTY);
const initializingStaticBlock = new ESStaticBlock(new ESBlock('{ Name.count = 0; }'));

export const STATIC_BLOCKS =
{
    EMPTY: emptyStaticBlock,
    INITIALIZING: initializingStaticBlock
};
