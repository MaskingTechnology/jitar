
import { ESArrowFunction, ESBlock, ESExpression, ESField } from '../../../src/model';

const publicField = new ESField('name', false, false, undefined);
const objectField = new ESField('options', false, false, new ESExpression('{}'));
const arrowFunctionField = new ESField('handle', false, false, new ESArrowFunction([], new ESBlock('{return 1;}')));
const privateField = new ESField('secret', false, true, undefined);
const staticField = new ESField('count', true, false, new ESExpression('0'));
const privateStaticField = new ESField('instances', true, true, new ESExpression('[]'));
const initializedField = new ESField('name', false, false, new ESExpression('"Peter"'));

export const FIELDS =
{
    PUBLIC: publicField,
    PRIVATE: privateField,
    STATIC: staticField,
    PRIVATE_STATIC: privateStaticField,
    INITIALIZED: initializedField,
    OBJECT: objectField,
    ARROW_FUNCTION: arrowFunctionField
};
