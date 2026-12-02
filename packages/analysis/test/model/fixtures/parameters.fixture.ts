
import { ESExpression, ESIdentifierBinding, ESObjectBinding, ESParameter, ESRestBinding } from '../../../src/model';

import { BINDING_PROPERTIES } from './bindingProperties.fixture';

const plainParameter = new ESParameter(new ESIdentifierBinding('a'), undefined);
const initializedParameter = new ESParameter(new ESIdentifierBinding('b'), new ESExpression('1'));
const destructuredParameter = new ESParameter(new ESObjectBinding([BINDING_PROPERTIES.SHORTHAND]), undefined);
const restParameter = new ESParameter(new ESRestBinding(new ESIdentifierBinding('rest')), undefined);
const valueParameter = new ESParameter(new ESIdentifierBinding('value'), undefined);

export const PARAMETERS =
{
    PLAIN: plainParameter,
    INITIALIZED: initializedParameter,
    DESTRUCTURED: destructuredParameter,
    REST: restParameter,
    VALUE: valueParameter
};
