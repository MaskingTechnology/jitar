
import { ESBlock, ESGeneratorFunction } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const namedGeneratorFunction = new ESGeneratorFunction('numbers', [PARAMETERS.PLAIN], new ESBlock('{ yield a; }'));
const anonymousGeneratorFunction = new ESGeneratorFunction(undefined, [], BLOCKS.EMPTY);
const asyncGeneratorFunction = new ESGeneratorFunction('numbers', [], BLOCKS.EMPTY, true);

export const GENERATOR_FUNCTIONS =
{
    NAMED: namedGeneratorFunction,
    ANONYMOUS: anonymousGeneratorFunction,
    ASYNC: asyncGeneratorFunction
};
