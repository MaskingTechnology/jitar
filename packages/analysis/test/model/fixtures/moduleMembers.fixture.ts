
import { ESModuleMember } from '../../../src/model';

const plainModuleMember = new ESModuleMember('name');
const aliasedModuleMember = new ESModuleMember('name', 'alias');

export const MODULE_MEMBERS =
{
    PLAIN: plainModuleMember,
    ALIASED: aliasedModuleMember
};
