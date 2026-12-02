
import { ESBlock, ESSetter } from '../../../src/model';

import { PARAMETERS } from './parameters.fixture';

const publicSetter = new ESSetter('name', false, false, PARAMETERS.VALUE, new ESBlock('{ this.#name = value; }'));
const privateSetter = new ESSetter('name', false, true, PARAMETERS.VALUE, new ESBlock('{ this.#value = value; }'));
const staticSetter = new ESSetter('count', true, false, PARAMETERS.VALUE, new ESBlock('{ }'));

export const SETTERS =
{
    PUBLIC: publicSetter,
    PRIVATE: privateSetter,
    STATIC: staticSetter
};
