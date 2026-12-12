
import { ESExpression, ESBindingIdentifier, ESVariable } from '../../../src/model';

import { ARROW_FUNCTIONS } from './arrowFunctions.fixture';
import { EXPRESSIONS } from './expressions.fixture';
import { OBJECT_BINDING_PATTERNS } from './objectBindingPatterns.fixture';

const constVariable = new ESVariable('const', new ESBindingIdentifier('name'), new ESExpression('"Peter"'));
const letVariable = new ESVariable('let', new ESBindingIdentifier('count'), undefined);
const varVariable = new ESVariable('var', new ESBindingIdentifier('total'), new ESExpression('0'));
const objectVariable = new ESVariable('const', new ESBindingIdentifier('options'), EXPRESSIONS.OBJECT);
const functionVariable = new ESVariable('const', new ESBindingIdentifier('sum'), ARROW_FUNCTIONS.PARAMETERS);
const destructuredVariable = new ESVariable('const', OBJECT_BINDING_PATTERNS.PROPERTIES, new ESExpression('person'));

export const VARIABLES =
{
    CONST: constVariable,
    LET: letVariable, // Has no initializer
    VAR: varVariable,
    OBJECT: objectVariable,
    FUNCTION: functionVariable,
    DESTRUCTURED: destructuredVariable
};
