
import { File } from '@jitar/sourcing';

import { FILENAMES } from './filenames.fixture';

export const FILES =
{
    // Exists in the file manager, but not on the file system that dotenv reads from
    UNLOADABLE: new File(FILENAMES.UNLOADABLE, 'text/plain', '')
};
