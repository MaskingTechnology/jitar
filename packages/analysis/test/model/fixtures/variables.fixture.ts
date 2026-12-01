
import { ESExpression, ESIdentifierBinding, ESVariable } from '../../../src/model';

import { ARROW_FUNCTIONS } from './arrowFunctions.fixture';
import { EXPRESSIONS } from './expressions.fixture';
import { OBJECT_BINDINGS } from './objectBindings.fixture';

const constVariable = new ESVariable('const', new ESIdentifierBinding('name'), new ESExpression('"Peter"'));
const letVariable = new ESVariable('let', new ESIdentifierBinding('count'), undefined);
const varVariable = new ESVariable('var', new ESIdentifierBinding('total'), new ESExpression('0'));
const objectVariable = new ESVariable('const', new ESIdentifierBinding('options'), EXPRESSIONS.OBJECT);
const functionVariable = new ESVariable('const', new ESIdentifierBinding('sum'), ARROW_FUNCTIONS.PARAMETERS);
const destructuredVariable = new ESVariable('const', OBJECT_BINDINGS.PROPERTIES, new ESExpression('person'));

export const VARIABLES =
{
    CONST: constVariable,
    LET: letVariable, // Has no initializer
    VAR: varVariable,
    OBJECT: objectVariable,
    FUNCTION: functionVariable,
    DESTRUCTURED: destructuredVariable
};
