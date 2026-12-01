
import { ESArrayBinding, ESBindingElement, ESObjectBinding } from '../../../src/model';

import { BINDING_ELEMENTS } from './bindingElements.fixture';

const emptyArrayBinding = new ESArrayBinding([]);

const elementsArrayBinding = new ESArrayBinding([
    BINDING_ELEMENTS.PLAIN,
    BINDING_ELEMENTS.INITIALIZED,
    BINDING_ELEMENTS.REST
]);

const nestedArrayBinding = new ESArrayBinding([
    new ESBindingElement(new ESObjectBinding([BINDING_ELEMENTS.PROPERTY]), undefined),
    BINDING_ELEMENTS.PLAIN
]);

export const ARRAY_BINDINGS =
{
    EMPTY: emptyArrayBinding,
    ELEMENTS: elementsArrayBinding,
    NESTED: nestedArrayBinding
};
