
import { describe, expect, it } from 'vitest';

import { FILENAMES, SEGMENT_NAMES } from '../../fixtures';

import { APPLICATION_READERS } from './fixtures';

const reader = APPLICATION_READERS.GENERAL;

describe('source/application/Reader', () =>
{
    describe('.read()', () =>
    {
        it('should read the modules from the source folder', async () =>
        {
            const application = await reader.read();

            const filenames = application.repository.modules.map(module => module.filename);

            expect(filenames).toContain(FILENAMES.ACCOUNT);
            expect(filenames).toContain(FILENAMES.REPORT);
        });

        it('should not read the modules that are ignored by the configuration', async () =>
        {
            const application = await reader.read();

            const module = application.repository.get(FILENAMES.IGNORED);

            expect(module).toBeUndefined();
        });

        it('should read the segments from the segments folder', async () =>
        {
            const application = await reader.read();

            const segment = application.segmentation.getSegment(SEGMENT_NAMES.BANK);

            expect(segment).toBeDefined();
        });
    });
});
