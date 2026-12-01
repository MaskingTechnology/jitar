
import { ESBindingElement, ESExpression, ESIdentifierBinding } from '../../../src/model';

import { IDENTIFIER_BINDINGS } from './identifierBindings.fixture';
import { PROPERTY_BINDINGS } from './propertyBindings.fixture';

const plainBindingElement = new ESBindingElement(new ESIdentifierBinding('a'), undefined);
const initializedBindingElement = new ESBindingElement(new ESIdentifierBinding('b'), new ESExpression('2'));
const restBindingElement = new ESBindingElement(IDENTIFIER_BINDINGS.REST, undefined);
const propertyBindingElement = new ESBindingElement(PROPERTY_BINDINGS.SAME, undefined);
const initializedPropertyBindingElement = new ESBindingElement(PROPERTY_BINDINGS.RENAMED, new ESExpression('42'));

export const BINDING_ELEMENTS =
{
    PLAIN: plainBindingElement,
    INITIALIZED: initializedBindingElement,
    REST: restBindingElement,
    PROPERTY: propertyBindingElement,
    INITIALIZED_PROPERTY: initializedPropertyBindingElement
};
