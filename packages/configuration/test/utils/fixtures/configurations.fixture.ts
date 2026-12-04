
import { ENVIRONMENTS } from './environments.fixture';

const jsonConfiguration = { source: './source', target: './target' };

// Uses multiple variables in a single value
const envSetInput = { url: `http://\${${ENVIRONMENTS.HOST.KEY}}:\${${ENVIRONMENTS.PORT.KEY}}` };
const envSetOutput = { url: `http://${ENVIRONMENTS.HOST.VALUE}:${ENVIRONMENTS.PORT.VALUE}` };

// Uses an unquoted variable as a number value, so the input is raw JSON text
const envNumberInput = `{ "port": \${${ENVIRONMENTS.PORT.KEY}} }`;
const envNumberOutput = { port: Number(ENVIRONMENTS.PORT.VALUE) };

// Uses a variable that is not set
const envMissingInput = { trustKey: `\${${ENVIRONMENTS.MISSING.KEY}}` };

// Uses a placeholder without a name (accepted limit, see AGENTS.md)
const envEmptyInput = { trustKey: ENVIRONMENTS.EMPTY.PLACEHOLDER };

// Uses a variable in a key, which is replaced too (accepted limit, see AGENTS.md)
const envKeyInput = { [`\${${ENVIRONMENTS.HOST.KEY}}`]: 'value' };
const envKeyOutput = { [ENVIRONMENTS.HOST.VALUE]: 'value' };

// Special JSON characters must end up unchanged in the value
const envSpecialInput = { source: `\${${ENVIRONMENTS.BACKSLASH.KEY}}`, trustKey: `\${${ENVIRONMENTS.QUOTE.KEY}}` };
const envSpecialOutput = { source: ENVIRONMENTS.BACKSLASH.VALUE, trustKey: ENVIRONMENTS.QUOTE.VALUE };

export const CONFIGURATIONS =
{
    JSON: jsonConfiguration,
    ENV_SET_INPUT: envSetInput,
    ENV_SET_OUTPUT: envSetOutput,
    ENV_NUMBER_INPUT: envNumberInput,
    ENV_NUMBER_OUTPUT: envNumberOutput,
    ENV_MISSING_INPUT: envMissingInput,
    ENV_EMPTY_INPUT: envEmptyInput,
    ENV_KEY_INPUT: envKeyInput,
    ENV_KEY_OUTPUT: envKeyOutput,
    ENV_SPECIAL_INPUT: envSpecialInput,
    ENV_SPECIAL_OUTPUT: envSpecialOutput
};
