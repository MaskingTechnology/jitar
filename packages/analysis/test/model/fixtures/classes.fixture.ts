
import { ESClass, ESConstructor, ESBlock, ESParameter, ESBindingIdentifier, ESExpression, ESField, ESMethod, ESGeneratorMethod, ESGetter, ESSetter } from '../../../src/model';

const personMembers =
[
    new ESField('name', false, true, new ESExpression('"Peter"')),
    new ESField('age', false, true, undefined),
    new ESField('length', false, false, undefined),
    new ESField('secret', false, true, undefined),
    new ESConstructor([new ESParameter(new ESBindingIdentifier('age'), undefined)], new ESBlock('{ this.#age = age; }')),
    new ESGetter('name', false, false, new ESBlock('{ return this.#name; }')),
    new ESGetter('age', false, false, new ESBlock('{ return this.#age; }')),
    new ESSetter('age', false, false, new ESParameter(new ESBindingIdentifier('age'), undefined), new ESBlock('{ this.#age = age; }')),
    new ESMethod('secretStuff', false, true, [], new ESBlock('{ }')),
    new ESMethod('toString', false, false, [], new ESBlock('{ return `${this.#name} (${this.#age})` }')),
    new ESGeneratorMethod('createJohn', false, false, [], new ESBlock('{ }'))
];

const customerMembers =
[
    new ESField('length', false, false, undefined),
    new ESMethod('greet', false, false, [], new ESBlock('{}'))
];

// Static and instance versions of a public field, getter and setter
const staticMembers =
[
    new ESField('count', true, false, new ESExpression('0')),
    new ESField('label', false, false, undefined),
    new ESGetter('total', true, false, new ESBlock('{ return 0; }')),
    new ESGetter('title', false, false, new ESBlock('{ return ""; }')),
    new ESSetter('total', true, false, new ESParameter(new ESBindingIdentifier('value'), undefined), new ESBlock('{ }')),
    new ESSetter('title', false, false, new ESParameter(new ESBindingIdentifier('value'), undefined), new ESBlock('{ }'))
];

const personClass = new ESClass('Person', undefined, personMembers);
const customerClass = new ESClass('Customer', 'Person', customerMembers);
const anonymousClass = new ESClass(undefined, undefined, []);
const staticMembersClass = new ESClass('Counter', undefined, staticMembers);

export const CLASSES =
{
    PERSON: personClass,
    CUSTOMER: customerClass, // Extends Person
    ANONYMOUS: anonymousClass,
    STATIC_MEMBERS: staticMembersClass
};
