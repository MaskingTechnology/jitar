
import { ESObjectBindingPattern } from '../../../src/model';

import { BINDING_PROPERTIES } from './bindingProperties.fixture';
import { BINDING_RESTS } from './bindingRests.fixture';

const emptyObjectBinding = new ESObjectBindingPattern([]);

const propertiesObjectBinding = new ESObjectBindingPattern([
    BINDING_PROPERTIES.SHORTHAND,
    BINDING_PROPERTIES.INITIALIZED_RENAMED,
    BINDING_RESTS.IDENTIFIER
]);

export const OBJECT_BINDING_PATTERNS =
{
    EMPTY: emptyObjectBinding,
    PROPERTIES: propertiesObjectBinding
};
