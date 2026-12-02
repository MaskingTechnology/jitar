
import { ESBindingElement, ESIdentifierBinding, ESObjectBinding, ESPropertyBinding } from '../../../src/model';

const samePropertyBinding = new ESPropertyBinding('name', 'name');
const renamedPropertyBinding = new ESPropertyBinding('age', 'years');

// address: { city }
const cityBinding = new ESObjectBinding([new ESBindingElement(new ESIdentifierBinding('city'), undefined)]);
const nestedPropertyBinding = new ESPropertyBinding('address', '{city}', cityBinding);

export const PROPERTY_BINDINGS =
{
    SAME: samePropertyBinding,
    RENAMED: renamedPropertyBinding,
    NESTED: nestedPropertyBinding
};
