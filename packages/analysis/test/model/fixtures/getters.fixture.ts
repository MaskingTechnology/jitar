
import { ESBlock, ESGetter } from '../../../src/model';

const publicGetter = new ESGetter('name', false, false, new ESBlock('{ return this.#name; }'));
const privateGetter = new ESGetter('name', false, true, new ESBlock('{ return this.#value; }'));
const staticGetter = new ESGetter('count', true, false, new ESBlock('{ return 0; }'));

export const GETTERS =
{
    PUBLIC: publicGetter,
    PRIVATE: privateGetter,
    STATIC: staticGetter
};
