
import { ESBlock, ESGeneratorMethod } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const publicGeneratorMethod = new ESGeneratorMethod('numbers', 'public', 'instance', [PARAMETERS.PLAIN], new ESBlock('{ yield a; }'));
const asyncGeneratorMethod = new ESGeneratorMethod('numbers', 'public', 'instance', [], BLOCKS.EMPTY, true);
const staticGeneratorMethod = new ESGeneratorMethod('numbers', 'public', 'static', [], BLOCKS.EMPTY);
const privateGeneratorMethod = new ESGeneratorMethod('numbers', 'private', 'instance', [], BLOCKS.EMPTY);
const staticPrivateAsyncGeneratorMethod = new ESGeneratorMethod('numbers', 'private', 'static', [], BLOCKS.EMPTY, true);

export const GENERATOR_METHODS =
{
    PUBLIC: publicGeneratorMethod,
    ASYNC: asyncGeneratorMethod,
    STATIC: staticGeneratorMethod,
    PRIVATE: privateGeneratorMethod,
    STATIC_PRIVATE_ASYNC: staticPrivateAsyncGeneratorMethod
};
