
import { ESBindingElement, ESExpression, ESBindingIdentifier } from '../../../src/model';

import { BINDING_RESTS } from './bindingRests.fixture';

const plainBindingElement = new ESBindingElement(new ESBindingIdentifier('a'), undefined);
const initializedBindingElement = new ESBindingElement(new ESBindingIdentifier('b'), new ESExpression('2'));
const restBindingElement = new ESBindingElement(BINDING_RESTS.IDENTIFIER, undefined);

export const BINDING_ELEMENTS =
{
    PLAIN: plainBindingElement,
    INITIALIZED: initializedBindingElement,
    REST: restBindingElement
};
