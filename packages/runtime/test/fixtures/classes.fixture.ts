
import { Class } from '@jitar/execution';

class Person { }
class Unknown { }

const personClass = new Class('test/Person', Person);

export const CLASSES =
{
    PERSON: personClass,
    UNKNOWN_IMPLEMENTATION: Unknown,
    UNKNOWN_FQN: 'test/Unknown'
};
