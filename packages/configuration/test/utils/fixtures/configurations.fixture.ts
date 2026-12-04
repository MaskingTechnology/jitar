
import { ENVIRONMENTS } from './environments.fixture';

const jsonConfiguration = { source: './source', target: './target' };

// Uses multiple variables in a single value
const envSetInput = { url: `http://\${${ENVIRONMENTS.HOST.KEY}}:\${${ENVIRONMENTS.PORT.KEY}}` };
const envSetOutput = { url: `http://${ENVIRONMENTS.HOST.VALUE}:${ENVIRONMENTS.PORT.VALUE}` };

// Missing variables are replaced with the string 'null'
const envMissingInput = { source: `\${${ENVIRONMENTS.MISSING.KEY}}` };
const envMissingOutput = { source: 'null' };

export const CONFIGURATIONS =
{
    EMPTY: {},
    JSON: jsonConfiguration,
    ENV_SET_INPUT: envSetInput,
    ENV_SET_OUTPUT: envSetOutput,
    ENV_MISSING_INPUT: envMissingInput,
    ENV_MISSING_OUTPUT: envMissingOutput
};
