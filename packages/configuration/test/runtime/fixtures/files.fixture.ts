
import { File } from '@jitar/sourcing';

import { CONFIGURATIONS } from './configurations.fixture';
import { FILENAMES } from './filenames.fixture';

export const FILES =
{
    DEFAULT: new File(FILENAMES.DEFAULT, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.DEFAULT)),
    CUSTOM: new File(FILENAMES.CUSTOM, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.CUSTOM)),
    EMPTY_BUILD: new File(FILENAMES.EMPTY_BUILD, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.EMPTY_BUILD)),
    INVALID: new File(FILENAMES.INVALID, 'application/json', JSON.stringify(CONFIGURATIONS.INPUT.INVALID))
};
