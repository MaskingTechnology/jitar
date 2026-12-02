
import { ESBindingElement, ESBindingProperty, ESExpression, ESBindingIdentifier, ESObjectBindingPattern } from '../../../src/model';

// name
const shorthandBindingProperty = new ESBindingProperty('name', new ESBindingElement(new ESBindingIdentifier('name'), undefined));

// name='Peter'
const initializedShorthandBindingProperty = new ESBindingProperty('name', new ESBindingElement(new ESBindingIdentifier('name'), new ESExpression('\'Peter\'')));

// age:years
const renamedBindingProperty = new ESBindingProperty('age', new ESBindingElement(new ESBindingIdentifier('years'), undefined));

// age:years=42
const initializedRenamedBindingProperty = new ESBindingProperty('age', new ESBindingElement(new ESBindingIdentifier('years'), new ESExpression('42')));

// address:{city}
const cityBinding = new ESObjectBindingPattern([new ESBindingProperty('city', new ESBindingElement(new ESBindingIdentifier('city'), undefined))]);
const nestedBindingProperty = new ESBindingProperty('address', new ESBindingElement(cityBinding, undefined));

export const BINDING_PROPERTIES =
{
    SHORTHAND: shorthandBindingProperty,
    INITIALIZED_SHORTHAND: initializedShorthandBindingProperty,
    RENAMED: renamedBindingProperty,
    INITIALIZED_RENAMED: initializedRenamedBindingProperty,
    NESTED: nestedBindingProperty
};
