
import { ESArrayBindingPattern, ESBindingElement, ESBindingIdentifier, ESBindingRest } from '../../../src/model';

// ...rest
const identifierRestBinding = new ESBindingRest(new ESBindingIdentifier('rest'));

// ...[first,second]
const patternRestBinding = new ESBindingRest(new ESArrayBindingPattern([
    new ESBindingElement(new ESBindingIdentifier('first'), undefined),
    new ESBindingElement(new ESBindingIdentifier('second'), undefined)
]));

export const BINDING_RESTS =
{
    IDENTIFIER: identifierRestBinding,
    PATTERN: patternRestBinding
};
