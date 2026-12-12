
import { ESArrayBindingPattern, ESBindingElement, ESObjectBindingPattern } from '../../../src/model';

import { BINDING_ELEMENTS } from './bindingElements.fixture';
import { BINDING_PROPERTIES } from './bindingProperties.fixture';

const emptyArrayBinding = new ESArrayBindingPattern([]);

const elementsArrayBinding = new ESArrayBindingPattern([
    BINDING_ELEMENTS.PLAIN,
    BINDING_ELEMENTS.INITIALIZED,
    BINDING_ELEMENTS.REST
]);

const nestedArrayBinding = new ESArrayBindingPattern([
    new ESBindingElement(new ESObjectBindingPattern([BINDING_PROPERTIES.SHORTHAND]), undefined),
    BINDING_ELEMENTS.PLAIN
]);

export const ARRAY_BINDING_PATTERNS =
{
    EMPTY: emptyArrayBinding,
    ELEMENTS: elementsArrayBinding,
    NESTED: nestedArrayBinding
};
