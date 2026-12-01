
import { ESPropertyBinding } from '../../../src/model';

const samePropertyBinding = new ESPropertyBinding('name', 'name');
const renamedPropertyBinding = new ESPropertyBinding('age', 'years');

export const PROPERTY_BINDINGS =
{
    SAME: samePropertyBinding,
    RENAMED: renamedPropertyBinding
};
