
import Class from '../../../src/models/Class';

class Person { }

class Unregistered { }

export const CLASS_IMPLEMENTATIONS =
{
    PERSON: Person,
    UNREGISTERED: Unregistered // Not added to any segment
};

export const CLASSES =
{
    PERSON: new Class('Person', Person)
};
