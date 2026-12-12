
import { ESMethod } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const publicMethod = new ESMethod('greet', false, false, [], BLOCKS.EMPTY);
const privateMethod = new ESMethod('sum', false, true, [PARAMETERS.PLAIN, PARAMETERS.INITIALIZED], BLOCKS.RETURN);
const staticMethod = new ESMethod('create', true, false, [], BLOCKS.EMPTY);
const asyncMethod = new ESMethod('load', false, false, [PARAMETERS.PLAIN], BLOCKS.EMPTY, true);
const staticAsyncPrivateMethod = new ESMethod('fetch', true, true, [], BLOCKS.EMPTY, true);

export const METHODS =
{
    PUBLIC: publicMethod,
    PRIVATE: privateMethod,
    STATIC: staticMethod,
    ASYNC: asyncMethod,
    STATIC_ASYNC_PRIVATE: staticAsyncPrivateMethod
};
