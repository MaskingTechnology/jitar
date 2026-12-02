
import { ESBindingElement, ESBindingProperty, ESExpression, ESIdentifierBinding, ESObjectBinding } from '../../../src/model';

// name
const shorthandBindingProperty = new ESBindingProperty('name', new ESBindingElement(new ESIdentifierBinding('name'), undefined));

// name='Peter'
const initializedShorthandBindingProperty = new ESBindingProperty('name', new ESBindingElement(new ESIdentifierBinding('name'), new ESExpression('\'Peter\'')));

// age:years
const renamedBindingProperty = new ESBindingProperty('age', new ESBindingElement(new ESIdentifierBinding('years'), undefined));

// age:years=42
const initializedRenamedBindingProperty = new ESBindingProperty('age', new ESBindingElement(new ESIdentifierBinding('years'), new ESExpression('42')));

// address:{city}
const cityBinding = new ESObjectBinding([new ESBindingProperty('city', new ESBindingElement(new ESIdentifierBinding('city'), undefined))]);
const nestedBindingProperty = new ESBindingProperty('address', new ESBindingElement(cityBinding, undefined));

export const BINDING_PROPERTIES =
{
    SHORTHAND: shorthandBindingProperty,
    INITIALIZED_SHORTHAND: initializedShorthandBindingProperty,
    RENAMED: renamedBindingProperty,
    INITIALIZED_RENAMED: initializedRenamedBindingProperty,
    NESTED: nestedBindingProperty
};
