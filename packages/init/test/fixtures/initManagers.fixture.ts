
import { fileURLToPath } from 'node:url';

import InitManager from '../../src/InitManager';

const templateRootPath = fileURLToPath(new URL('../../templates', import.meta.url));

const generalManager = new InitManager(templateRootPath);

export const INIT_MANAGERS =
{
    GENERAL: generalManager
};
