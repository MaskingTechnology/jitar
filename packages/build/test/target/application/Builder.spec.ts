
import { beforeEach, describe, expect, it } from 'vitest';

import { InvalidLocation } from '@jitar/sourcing';

import BuildingModuleFailed from '../../../src/target/module/errors/BuildingModuleFailed';

import { targetFileSystem } from '../../fixtures';

import { APPLICATIONS, BUILDERS, FILENAMES } from './fixtures';

const builder = BUILDERS.GENERAL;

beforeEach(() =>
{
    targetFileSystem.clear();
});

describe('target/application/Builder', () =>
{
    describe('.build(application)', () =>
    {
        // Which modules and segment files are written is covered by the module and segment builder tests

        it('should write the modules and the segment files of the application to the target location', async () =>
        {
            await builder.build(APPLICATIONS.SEGMENTED);

            expect(targetFileSystem.filenames).toEqual([
                FILENAMES.BANK_SEGMENT,
                FILENAMES.ACCOUNT_BANK,
                FILENAMES.ACCOUNT,
                FILENAMES.ACCOUNT_REMOTE,
                FILENAMES.TRANSFER_BANK,
                FILENAMES.TRANSFER,
                FILENAMES.TRANSFER_REMOTE,
                FILENAMES.PAGE
            ]);
        });

        it('should throw the error of a module that cannot be built', async () =>
        {
            const promise = builder.build(APPLICATIONS.INVALID);

            await expect(promise).rejects.toEqual(new BuildingModuleFailed(FILENAMES.OUTSIDE, new InvalidLocation(FILENAMES.OUTSIDE)));
        });
    });
});
