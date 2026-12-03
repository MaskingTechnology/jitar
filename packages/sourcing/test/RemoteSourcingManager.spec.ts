
import { describe, expect, it } from 'vitest';

import RemoteFilesNotSupported from '../src/files/errors/RemoteFilesNotSupported';

import { FILENAMES, SOURCING_MANAGERS } from './fixtures';

const sourcingManager = SOURCING_MANAGERS.REMOTE;

describe('RemoteSourcingManager', () =>
{
    // The remote sourcing manager is a placeholder. Its file system refuses
    // all operations that need to validate a location.

    describe('.fork(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => sourcingManager.fork(FILENAMES.INPUTS.REMOTE_LOCATION);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });
});
