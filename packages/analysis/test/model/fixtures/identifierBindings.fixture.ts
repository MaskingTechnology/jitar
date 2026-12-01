
import { ESIdentifierBinding } from '../../../src/model';

const plainIdentifierBinding = new ESIdentifierBinding('name');
const restIdentifierBinding = new ESIdentifierBinding('rest', true);

export const IDENTIFIER_BINDINGS =
{
    PLAIN: plainIdentifierBinding,
    REST: restIdentifierBinding
};
