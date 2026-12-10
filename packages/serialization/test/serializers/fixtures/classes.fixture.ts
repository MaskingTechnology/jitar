
class Data
{
    a?: number;
    b?: boolean;
}

class Constructed
{
    #a: number;
    #b: boolean;
    #c?: string;

    constructor(a: number, b: boolean)
    {
        this.#a = a;
        this.#b = b;
    }

    get a() { return this.#a; }

    get b() { return this.#b; }

    get c() { return this.#c; }

    set c(c) { this.#c = c; }
}

class Nested
{
    name: string;
    #constructed: Constructed;

    constructor(name: string, constructed: Constructed)
    {
        this.name = name;
        this.#constructed = constructed;
    }

    get constructed() { return this.#constructed; }
}

class PrivateFieldClass
{
    #a: number;
    // eslint-disable-next-line no-unused-private-class-members, sonarjs/no-unused-private-class-members
    #b: boolean;
    // eslint-disable-next-line no-unused-private-class-members, sonarjs/no-unused-private-class-members
    #c?: string;

    constructor(a: number, b: boolean, c?: string)
    {
        this.#a = a;
        this.#b = b;
        this.#c = c;
    }

    get d() { return this.#a; }
}

class Rest
{
    readonly #values: number[];

    constructor(...values: number[])
    {
        this.#values = values;
    }

    get values() { return this.#values; }
}

class Destructured
{
    readonly #a: number;
    readonly #b: number;

    // The default value is needed because the reflector constructs the class without arguments
    constructor({ a = 0, b = 0 } = {})
    {
        this.#a = a;
        this.#b = b;
    }

    get a() { return this.#a; }

    get b() { return this.#b; }
}

// Is known by the class resolver under the name of a global (Event)
class GlobalNamed
{
    a?: number;
}

// Only used by the reflection tests, so it is reflected for the first time there
class Reflected
{
    a?: number;
}

// Only used by the class check test, so it is checked for the first time there
class Checked
{
    a?: number;
}

// Is not known by the class resolver
class Unresolvable
{
    a?: number;
}

const dataClass = new Data();
dataClass.a = 1;
dataClass.b = true;

const constructedClass = new Constructed(1, true);
constructedClass.c = 'hello';

const nestedClass = new Nested('hello', constructedClass);
const privateClass = new PrivateFieldClass(1, true);
const restClass = new Rest(1, 2);
const destructuredClass = new Destructured({ a: 1, b: 2 });
const unresolvableClass = new Unresolvable();
const globalNamedClass = new GlobalNamed();
const reflectedClass = new Reflected();
const checkedClass = new Checked();
globalNamedClass.a = 1;
reflectedClass.a = 1;

const serializedDataClass = { serialized: true, name: 'class', key: 'Data', args: {}, fields: { a: 1, b: true } };
const serializedConstructedClass = { serialized: true, name: 'class', key: 'Constructed', args: { '0': 1, '1': true }, fields: { c: 'hello' } };
const serializedNestedClass = { serialized: true, name: 'class', key: 'Nested', args: { '0': 'hello', '1': { serialized: true, name: 'class', key: 'Constructed', args: { '0': 1, '1': true }, fields: { c: 'hello' } } }, fields: {} };
const serializedPrivateClass = { serialized: true, name: 'class', key: 'PrivateFieldClass', args: { '0': undefined, '1': undefined, '2': undefined }, fields: {} };
const serializedRestClass = { serialized: true, name: 'class', key: 'Rest', args: { '0': [1, 2] }, fields: {} };
// A destructured parameter has no single name, so its value can't be read
const serializedDestructuredClass = { serialized: true, name: 'class', key: 'Destructured', args: { '0': undefined }, fields: {} };

const serializedInvalidClass = { serialized: true, name: 'class', key: 'Invalid', args: {}, fields: {} };
const serializedUnserializableClass = { serialized: true, name: 'class', key: 'NotAFunction', args: {}, fields: {} };
const serializedGlobalNamedClass = { serialized: true, name: 'class', key: 'Event', args: {}, fields: { a: 1 } };
const serializedReflectedClass = { serialized: true, name: 'class', key: 'Reflected', args: {}, fields: { a: 1 } };
const serializedGlobalOnlyClass = { serialized: true, name: 'class', key: 'Function', args: { '0': 'return 42' }, fields: {} };

// JSON.parse creates __proto__ as an own key, which must never replace the prototype of the instance
const serializedPrototypeKeyClass = JSON.parse('{ "serialized": true, "name": "class", "key": "Data", "args": {}, "fields": { "__proto__": [], "a": 1 } }');

// Only the fields serialization writes are assigned, any other key from the input is ignored
const serializedUnknownFieldClass = { serialized: true, name: 'class', key: 'Data', args: {}, fields: { a: 1, b: true, isAdmin: true } };
const serializedReadOnlyFieldClass = { serialized: true, name: 'class', key: 'Constructed', args: { '0': 1, '1': true }, fields: { a: 99, c: 'hello' } };
const serializedConstructorFieldClass = { serialized: true, name: 'class', key: 'Nested', args: { '0': 'hello', '1': { serialized: true, name: 'class', key: 'Constructed', args: { '0': 1, '1': true }, fields: { c: 'hello' } } }, fields: { name: 'other' } };

const nonObject = 42;
const nonClassObject = new Object();
const nonFunctionConstructor = { constructor: 'class' };
const notSerialized = { name: 'class', key: 'Unserialized', args: {}, fields: {} };
const invalidName = { serialized: true, name: 'Class', key: 'Data', args: {}, fields: {} };
const invalidKey = { serialized: true, name: 'class', key: 123, args: {}, fields: {} };
const invalidArgs = { serialized: true, name: 'class', key: 'Invalid', args: [], fields: {} };
const invalidFields = { serialized: true, name: 'class', key: 'Invalid', args: {}, fields: [] };

export const CLASSES =
{
    Data, Constructed, Nested, PrivateFieldClass, Rest, Destructured, GlobalNamed, Reflected, Checked,
    DATA_INSTANCE: dataClass,
    DATA_SERIALIZED: serializedDataClass,
    CONSTRUCTED_INSTANCE: constructedClass,
    CONSTRUCTED_SERIALIZED: serializedConstructedClass,
    NESTED_INSTANCE: nestedClass,
    NESTED_SERIALIZED: serializedNestedClass,
    PRIVATE_INSTANCE: privateClass,
    PRIVATE_SERIALIZED: serializedPrivateClass,
    REST_INSTANCE: restClass,
    REST_SERIALIZED: serializedRestClass,
    DESTRUCTURED_INSTANCE: destructuredClass,
    DESTRUCTURED_SERIALIZED: serializedDestructuredClass,
    UNRESOLVABLE_INSTANCE: unresolvableClass,
    INVALID_SERIALIZED: serializedInvalidClass,
    UNSERIALIZABLE: serializedUnserializableClass,
    GLOBAL_NAMED_INSTANCE: globalNamedClass,
    GLOBAL_NAMED_SERIALIZED: serializedGlobalNamedClass,
    REFLECTED_INSTANCE: reflectedClass,
    REFLECTED_SERIALIZED: serializedReflectedClass,
    CHECKED_INSTANCE: checkedClass,
    GLOBAL_ONLY_SERIALIZED: serializedGlobalOnlyClass,
    PROTOTYPE_KEY_SERIALIZED: serializedPrototypeKeyClass,
    UNKNOWN_FIELD_SERIALIZED: serializedUnknownFieldClass,
    READ_ONLY_FIELD_SERIALIZED: serializedReadOnlyFieldClass,
    CONSTRUCTOR_FIELD_SERIALIZED: serializedConstructorFieldClass,
    NON_OBJECT: nonObject,
    NON_CLASS_OBJECT: nonClassObject,
    NON_FUNCTION_CONSTRUCTOR: nonFunctionConstructor,
    NOT_SERIALIZED: notSerialized,
    INVALID_NAME: invalidName,
    INVALID_KEY: invalidKey,
    INVALID_ARGS: invalidArgs,
    INVALID_FIELDS: invalidFields
};
