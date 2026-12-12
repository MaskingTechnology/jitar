
import { ESExpression, ESBindingIdentifier, ESObjectBindingPattern, ESParameter, ESBindingRest } from '../../../src/model';

import { BINDING_PROPERTIES } from './bindingProperties.fixture';

const plainParameter = new ESParameter(new ESBindingIdentifier('a'), undefined);
const initializedParameter = new ESParameter(new ESBindingIdentifier('b'), new ESExpression('1'));
const destructuredParameter = new ESParameter(new ESObjectBindingPattern([BINDING_PROPERTIES.SHORTHAND]), undefined);
const restParameter = new ESParameter(new ESBindingRest(new ESBindingIdentifier('rest')), undefined);
const valueParameter = new ESParameter(new ESBindingIdentifier('value'), undefined);

export const PARAMETERS =
{
    PLAIN: plainParameter,
    INITIALIZED: initializedParameter,
    DESTRUCTURED: destructuredParameter,
    REST: restParameter,
    VALUE: valueParameter
};
