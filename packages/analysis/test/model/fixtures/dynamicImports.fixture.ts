
import { ESDynamicImport, ESExpression } from '../../../src/model';

const plainDynamicImport = new ESDynamicImport('./module.js');
const chainedDynamicImport = new ESDynamicImport('./module.js', new ESExpression('.then(module=>module.run())'));

export const DYNAMIC_IMPORTS =
{
    PLAIN: plainDynamicImport,
    CHAINED: chainedDynamicImport
};
