
import { ESBlock, ESGeneratorMethod } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const publicGeneratorMethod = new ESGeneratorMethod('numbers', 'public', 'instance', [PARAMETERS.PLAIN], new ESBlock('{ yield a; }'));
const asyncGeneratorMethod = new ESGeneratorMethod('numbers', 'public', 'instance', [], BLOCKS.EMPTY, true);

export const GENERATOR_METHODS =
{
    PUBLIC: publicGeneratorMethod,
    ASYNC: asyncGeneratorMethod
};
