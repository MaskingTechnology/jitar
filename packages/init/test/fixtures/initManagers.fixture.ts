
import { fileURLToPath } from 'node:url';

import InitManager from '../../src/InitManager';

const templateRootPath = fileURLToPath(new URL('../../templates', import.meta.url));

const missingRootPath = fileURLToPath(new URL('./missing', import.meta.url));

const generalManager = new InitManager(templateRootPath);
const missingTemplatesManager = new InitManager(missingRootPath);

export const INIT_MANAGERS =
{
    GENERAL: generalManager,
    MISSING_TEMPLATES: missingTemplatesManager
};
