
import { ESBlock, ESSetter } from '../../../src/model';

import { PARAMETERS } from './parameters.fixture';

const publicSetter = new ESSetter('name', 'public', 'instance', PARAMETERS.VALUE, new ESBlock('{ this.#name = value; }'));
const privateSetter = new ESSetter('name', 'private', 'instance', PARAMETERS.VALUE, new ESBlock('{ this.#value = value; }'));
const staticSetter = new ESSetter('count', 'public', 'static', PARAMETERS.VALUE, new ESBlock('{ }'));

export const SETTERS =
{
    PUBLIC: publicSetter,
    PRIVATE: privateSetter,
    STATIC: staticSetter
};
