
class Named { }

class Fake { }

// Values the type serializer doesn't support, so the errors name their type

const classInstance = new Named();
const anonymousClassInstance = new (class { })();
const nullPrototypeObject = Object.create(null);

// An own constructor property must not change the name, it's read from the prototype
const ownConstructorObject = { constructor: Fake };

const serializedUnknown = { serialized: true, name: 'Unknown' };
const serializedWithoutName = { serialized: true, name: 42 };

export const TYPE_NAMES =
{
    CLASS_INSTANCE: classInstance,
    ANONYMOUS_CLASS_INSTANCE: anonymousClassInstance,
    NULL_PROTOTYPE_OBJECT: nullPrototypeObject,
    OWN_CONSTRUCTOR_OBJECT: ownConstructorObject,
    SERIALIZED_UNKNOWN: serializedUnknown,
    SERIALIZED_WITHOUT_NAME: serializedWithoutName
};
