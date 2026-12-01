
import { ESExpression, ESIdentifierBinding, ESObjectBinding, ESParameter } from '../../../src/model';

import { BINDING_ELEMENTS } from './bindingElements.fixture';

const plainParameter = new ESParameter(new ESIdentifierBinding('a'), undefined);
const initializedParameter = new ESParameter(new ESIdentifierBinding('b'), new ESExpression('1'));
const destructuredParameter = new ESParameter(new ESObjectBinding([BINDING_ELEMENTS.PROPERTY]), undefined);
const restParameter = new ESParameter(new ESIdentifierBinding('rest', true), undefined);
const valueParameter = new ESParameter(new ESIdentifierBinding('value'), undefined);

export const PARAMETERS =
{
    PLAIN: plainParameter,
    INITIALIZED: initializedParameter,
    DESTRUCTURED: destructuredParameter,
    REST: restParameter,
    VALUE: valueParameter
};
