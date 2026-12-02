
import { ESArrayBinding, ESBindingElement, ESIdentifierBinding, ESRestBinding } from '../../../src/model';

// ...rest
const identifierRestBinding = new ESRestBinding(new ESIdentifierBinding('rest'));

// ...[first,second]
const patternRestBinding = new ESRestBinding(new ESArrayBinding([
    new ESBindingElement(new ESIdentifierBinding('first'), undefined),
    new ESBindingElement(new ESIdentifierBinding('second'), undefined)
]));

export const REST_BINDINGS =
{
    IDENTIFIER: identifierRestBinding,
    PATTERN: patternRestBinding
};
