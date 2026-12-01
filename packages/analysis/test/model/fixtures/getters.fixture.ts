
import { ESBlock, ESGetter } from '../../../src/model';

const publicGetter = new ESGetter('name', 'public', 'instance', new ESBlock('{ return this.#name; }'));
const privateGetter = new ESGetter('name', 'private', 'instance', new ESBlock('{ return this.#value; }'));
const staticGetter = new ESGetter('count', 'public', 'static', new ESBlock('{ return 0; }'));

export const GETTERS =
{
    PUBLIC: publicGetter,
    PRIVATE: privateGetter,
    STATIC: staticGetter
};
