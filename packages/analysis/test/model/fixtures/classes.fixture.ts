
import { ESClass, ESConstructor, ESBlock, ESParameter, ESIdentifierBinding, ESExpression, ESField, ESMethod, ESGeneratorMethod, ESGetter, ESSetter } from '../../../src/model';

const personMembers =
[
    new ESField('name', 'private', 'instance', new ESExpression('"Peter"')),
    new ESField('age', 'private', 'instance', undefined),
    new ESField('length', 'public', 'instance', undefined),
    new ESField('secret', 'private', 'instance', undefined),
    new ESConstructor([new ESParameter(new ESIdentifierBinding('age'), undefined)], new ESBlock('{ this.#age = age; }')),
    new ESGetter('name', 'public', 'instance', new ESBlock('{ return this.#name; }')),
    new ESGetter('age', 'public', 'instance', new ESBlock('{ return this.#age; }')),
    new ESSetter('age', 'public', 'instance', new ESParameter(new ESIdentifierBinding('age'), undefined), new ESBlock('{ this.#age = age; }')),
    new ESMethod('secretStuff', 'private', 'instance', [], new ESBlock('{ }')),
    new ESMethod('toString', 'public', 'instance', [], new ESBlock('{ return `${this.#name} (${this.#age})` }')),
    new ESGeneratorMethod('createJohn', 'public', 'instance', [], new ESBlock('{ }'))
];

const customerMembers =
[
    new ESField('length', 'public', 'instance', undefined),
    new ESMethod('greet', 'public', 'instance', [], new ESBlock('{}'))
];

const personClass = new ESClass('Person', undefined, personMembers);
const customerClass = new ESClass('Customer', 'Person', customerMembers);
const anonymousClass = new ESClass(undefined, undefined, []);

export const CLASSES =
{
    PERSON: personClass,
    CUSTOMER: customerClass, // Extends Person
    ANONYMOUS: anonymousClass
};
