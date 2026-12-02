
import { ESBindingElement, ESExpression, ESIdentifierBinding } from '../../../src/model';

import { REST_BINDINGS } from './restBindings.fixture';

const plainBindingElement = new ESBindingElement(new ESIdentifierBinding('a'), undefined);
const initializedBindingElement = new ESBindingElement(new ESIdentifierBinding('b'), new ESExpression('2'));
const restBindingElement = new ESBindingElement(REST_BINDINGS.IDENTIFIER, undefined);

export const BINDING_ELEMENTS =
{
    PLAIN: plainBindingElement,
    INITIALIZED: initializedBindingElement,
    REST: restBindingElement
};
