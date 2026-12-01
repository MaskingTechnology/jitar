
import { ESObjectBinding } from '../../../src/model';

import { BINDING_ELEMENTS } from './bindingElements.fixture';

const emptyObjectBinding = new ESObjectBinding([]);

const propertiesObjectBinding = new ESObjectBinding([
    BINDING_ELEMENTS.PROPERTY,
    BINDING_ELEMENTS.INITIALIZED_PROPERTY,
    BINDING_ELEMENTS.REST
]);

export const OBJECT_BINDINGS =
{
    EMPTY: emptyObjectBinding,
    PROPERTIES: propertiesObjectBinding
};
