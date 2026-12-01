
import { ESMethod } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const publicMethod = new ESMethod('greet', 'public', 'instance', [], BLOCKS.EMPTY);
const privateMethod = new ESMethod('sum', 'private', 'instance', [PARAMETERS.PLAIN, PARAMETERS.INITIALIZED], BLOCKS.RETURN);
const staticMethod = new ESMethod('create', 'public', 'static', [], BLOCKS.EMPTY);
const asyncMethod = new ESMethod('load', 'public', 'instance', [PARAMETERS.PLAIN], BLOCKS.EMPTY, true);
const staticAsyncPrivateMethod = new ESMethod('fetch', 'private', 'static', [], BLOCKS.EMPTY, true);

export const METHODS =
{
    PUBLIC: publicMethod,
    PRIVATE: privateMethod,
    STATIC: staticMethod,
    ASYNC: asyncMethod,
    STATIC_ASYNC_PRIVATE: staticAsyncPrivateMethod
};
