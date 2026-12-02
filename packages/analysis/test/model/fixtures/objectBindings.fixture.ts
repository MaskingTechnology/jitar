
import { ESObjectBinding } from '../../../src/model';

import { BINDING_PROPERTIES } from './bindingProperties.fixture';
import { REST_BINDINGS } from './restBindings.fixture';

const emptyObjectBinding = new ESObjectBinding([]);

const propertiesObjectBinding = new ESObjectBinding([
    BINDING_PROPERTIES.SHORTHAND,
    BINDING_PROPERTIES.INITIALIZED_RENAMED,
    REST_BINDINGS.IDENTIFIER
]);

export const OBJECT_BINDINGS =
{
    EMPTY: emptyObjectBinding,
    PROPERTIES: propertiesObjectBinding
};
