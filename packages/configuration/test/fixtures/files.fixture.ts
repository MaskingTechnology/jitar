
import { File } from '@jitar/sourcing';

import { CONFIGURATIONS } from './configurations.fixture';
import { FILENAMES } from './filenames.fixture';

export const FILES =
{
    RUNTIME: new File(FILENAMES.RUNTIME, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.RUNTIME)),
    SERVICE: new File(FILENAMES.SERVICE, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.SERVICE))
};
