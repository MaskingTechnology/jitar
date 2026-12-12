
import { ESFunction } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const namedFunction = new ESFunction('sum', [PARAMETERS.PLAIN, PARAMETERS.INITIALIZED], BLOCKS.RETURN);
const anonymousFunction = new ESFunction(undefined, [], BLOCKS.EMPTY);
const asyncFunction = new ESFunction('load', [PARAMETERS.REST], BLOCKS.EMPTY, true);

export const FUNCTIONS =
{
    NAMED: namedFunction,
    ANONYMOUS: anonymousFunction,
    ASYNC: asyncFunction
};
