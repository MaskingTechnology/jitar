
import { ESBlock, ESConstructor } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const emptyConstructor = new ESConstructor([], BLOCKS.EMPTY);
const parametersConstructor = new ESConstructor([PARAMETERS.PLAIN, PARAMETERS.INITIALIZED], new ESBlock('{ this.a = a; }'));

export const CONSTRUCTORS =
{
    EMPTY: emptyConstructor,
    PARAMETERS: parametersConstructor
};
