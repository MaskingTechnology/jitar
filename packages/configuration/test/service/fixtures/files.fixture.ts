
import { File } from '@jitar/sourcing';

import { CONFIGURATIONS } from './configurations.fixture';
import { FILENAMES } from './filenames.fixture';

export const FILES =
{
    FULL: new File(FILENAMES.FULL, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.FULL)),
    MINIMAL: new File(FILENAMES.MINIMAL, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.MINIMAL)),
    INVALID: new File(FILENAMES.INVALID, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.INVALID))
};
