
import { ESBlock, ESGeneratorMethod } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const publicGeneratorMethod = new ESGeneratorMethod('numbers', false, false, [PARAMETERS.PLAIN], new ESBlock('{ yield a; }'));
const asyncGeneratorMethod = new ESGeneratorMethod('numbers', false, false, [], BLOCKS.EMPTY, true);
const staticGeneratorMethod = new ESGeneratorMethod('numbers', true, false, [], BLOCKS.EMPTY);
const privateGeneratorMethod = new ESGeneratorMethod('numbers', false, true, [], BLOCKS.EMPTY);
const staticPrivateAsyncGeneratorMethod = new ESGeneratorMethod('numbers', true, true, [], BLOCKS.EMPTY, true);

export const GENERATOR_METHODS =
{
    PUBLIC: publicGeneratorMethod,
    ASYNC: asyncGeneratorMethod,
    STATIC: staticGeneratorMethod,
    PRIVATE: privateGeneratorMethod,
    STATIC_PRIVATE_ASYNC: staticPrivateAsyncGeneratorMethod
};
