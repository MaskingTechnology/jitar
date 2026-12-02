
import { ESArrowFunction, ESBlock, ESExpression, ESField } from '../../../src/model';

const publicField = new ESField('name', 'public', 'instance', undefined);
const objectField = new ESField('options', 'public', 'instance', new ESExpression('{}'));
const arrowFunctionField = new ESField('handle', 'public', 'instance', new ESArrowFunction([], new ESBlock('{return 1;}')));
const privateField = new ESField('secret', 'private', 'instance', undefined);
const staticField = new ESField('count', 'public', 'static', new ESExpression('0'));
const privateStaticField = new ESField('instances', 'private', 'static', new ESExpression('[]'));
const initializedField = new ESField('name', 'public', 'instance', new ESExpression('"Peter"'));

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
