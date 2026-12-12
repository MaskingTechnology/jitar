
const numberValue = 1;
const boolValue = true;
const stringValue = 'hello';
const nullValue = null;
const undefinedValue = undefined;
const objectValue = {};
const nullPrototypeValue = Object.create(null);
const functionValue = () => {};

export const PRIMITIVES =
{
    NUMBER: numberValue,
    BOOL: boolValue,
    STRING: stringValue,
    NULL: nullValue,
    UNDEFINED: undefinedValue,
    OBJECT: objectValue,
    NULL_PROTOTYPE: nullPrototypeValue,
    FUNCTION: functionValue
};
