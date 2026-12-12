
import { ESArrowFunction } from '../../../src/model';

import { BLOCKS } from './blocks.fixture';
import { PARAMETERS } from './parameters.fixture';

const noParametersArrowFunction = new ESArrowFunction([], BLOCKS.EMPTY);
const parametersArrowFunction = new ESArrowFunction([PARAMETERS.PLAIN, PARAMETERS.INITIALIZED], BLOCKS.RETURN);
const asyncArrowFunction = new ESArrowFunction([PARAMETERS.DESTRUCTURED], BLOCKS.EMPTY, true);

export const ARROW_FUNCTIONS =
{
    NO_PARAMETERS: noParametersArrowFunction,
    PARAMETERS: parametersArrowFunction,
    ASYNC: asyncArrowFunction
};
