
import { ENVIRONMENTS } from './environments.fixture';

const jsonConfiguration = { source: './source', target: './target' };

// Uses multiple variables in a single value
const envSetInput = { url: `http://\${${ENVIRONMENTS.HOST.KEY}}:\${${ENVIRONMENTS.PORT.KEY}}` };
const envSetOutput = { url: `http://${ENVIRONMENTS.HOST.VALUE}:${ENVIRONMENTS.PORT.VALUE}` };

// Missing variables are replaced with the string 'null'
const envMissingInput = { source: `\${${ENVIRONMENTS.MISSING.KEY}}` };
const envMissingOutput = { source: 'null' };

// Special JSON characters must end up unchanged in the value
const envSpecialInput = { source: `\${${ENVIRONMENTS.BACKSLASH.KEY}}`, trustKey: `\${${ENVIRONMENTS.QUOTE.KEY}}` };
const envSpecialOutput = { source: ENVIRONMENTS.BACKSLASH.VALUE, trustKey: ENVIRONMENTS.QUOTE.VALUE };

export const CONFIGURATIONS =
{
    EMPTY: {},
    JSON: jsonConfiguration,
    ENV_SET_INPUT: envSetInput,
    ENV_SET_OUTPUT: envSetOutput,
    ENV_MISSING_INPUT: envMissingInput,
    ENV_MISSING_OUTPUT: envMissingOutput,
    ENV_SPECIAL_INPUT: envSpecialInput,
    ENV_SPECIAL_OUTPUT: envSpecialOutput
};
