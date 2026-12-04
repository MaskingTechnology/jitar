
import { NotImplemented } from '@jitar/errors';
import { type File, FileNotFound, LocalSourcingManager } from '@jitar/sourcing';

import { FILENAMES } from './filenames.fixture';
import { FILES } from './files.fixture';

class MockSourcingManager extends LocalSourcingManager
{
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    glob(pattern: string): Promise<string[]>
    {
        throw new NotImplemented();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    exists(filename: string): Promise<boolean>
    {
        throw new NotImplemented();
    }

    async read(filename: string): Promise<File>
    {
        switch (filename)
        {
            case FILENAMES.HTML: return FILES.HTML;
            case FILENAMES.PNG: return FILES.PNG;
            case FILENAMES.DIR_INDEX: return FILES.DIR_HTML;
            case FILENAMES.HOME: return FILES.HOME;
            default: throw new FileNotFound(filename);
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    delete(filename: string): Promise<void>
    {
        throw new NotImplemented();
    }
}

export const sourcingManager = new MockSourcingManager('');
