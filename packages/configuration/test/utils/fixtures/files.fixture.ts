
import { File } from '@jitar/sourcing';

import { CONFIGURATIONS } from './configurations.fixture';
import { FILENAMES } from './filenames.fixture';

export const FILES =
{
    JSON: new File(FILENAMES.JSON, 'application/json', JSON.stringify(CONFIGURATIONS.JSON)),
    NON_JSON: new File(FILENAMES.NON_JSON, 'text/plain', 'source: ./source'),
    MALFORMED_JSON: new File(FILENAMES.MALFORMED_JSON, 'application/json', '{ "source": '),
    ENV_SET: new File(FILENAMES.ENV_SET, 'application/json', JSON.stringify(CONFIGURATIONS.ENV_SET_INPUT)),
    ENV_NUMBER: new File(FILENAMES.ENV_NUMBER, 'application/json', CONFIGURATIONS.ENV_NUMBER_INPUT),
    ENV_MISSING: new File(FILENAMES.ENV_MISSING, 'application/json', JSON.stringify(CONFIGURATIONS.ENV_MISSING_INPUT)),
    ENV_SPECIAL: new File(FILENAMES.ENV_SPECIAL, 'application/json', JSON.stringify(CONFIGURATIONS.ENV_SPECIAL_INPUT)),
    ENV_EMPTY: new File(FILENAMES.ENV_EMPTY, 'application/json', JSON.stringify(CONFIGURATIONS.ENV_EMPTY_INPUT)),
    ENV_KEY: new File(FILENAMES.ENV_KEY, 'application/json', JSON.stringify(CONFIGURATIONS.ENV_KEY_INPUT))
};
