
import { beforeEach, describe, expect, it } from 'vitest';

import { InvalidLocation } from '@jitar/sourcing';

import BuildingModuleFailed from '../../../src/target/module/errors/BuildingModuleFailed';

import { targetFileSystem } from '../../fixtures';

import { APPLICATIONS, BUILDERS, FILENAMES, OUTPUTS } from './fixtures';

const builder = BUILDERS.GENERAL;

beforeEach(() =>
{
    targetFileSystem.clear();
});

describe('target/module/Builder', () =>
{
    describe('.build(application)', () =>
    {
        // The content of the module code is covered by the generator tests,
        // and the selection of segments by the segmentation tests.

        describe('unsegmented modules', () =>
        {
            it('should not write any module for an application without modules', async () =>
            {
                await builder.build(APPLICATIONS.EMPTY);

                expect(targetFileSystem.filenames).toHaveLength(0);
            });

            it('should only write the common module for an unsegmented module', async () =>
            {
                await builder.build(APPLICATIONS.UNSEGMENTED);

                expect(targetFileSystem.filenames).toEqual([FILENAMES.GREETING]);
            });
        });

        describe('segmented modules', () =>
        {
            it('should write the common, segment and remote modules for modules with implementations', async () =>
            {
                await builder.build(APPLICATIONS.SINGLE_SEGMENT);

                expect(targetFileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE,
                    FILENAMES.TRANSFER_BANK,
                    FILENAMES.TRANSFER,
                    FILENAMES.TRANSFER_REMOTE,
                    FILENAMES.PAGE
                ]);
            });

            it('should write the common, segment and remote code to their own modules', async () =>
            {
                await builder.build(APPLICATIONS.SINGLE_SEGMENT);

                expect(targetFileSystem.getContent(FILENAMES.TRANSFER)).toBe(OUTPUTS.TRANSFER_COMMON);
                expect(targetFileSystem.getContent(FILENAMES.TRANSFER_BANK)).toBe(OUTPUTS.TRANSFER_BANK);
                expect(targetFileSystem.getContent(FILENAMES.TRANSFER_REMOTE)).toBe(OUTPUTS.TRANSFER_REMOTE);
            });

            it('should write a segment module for every segment that has implementations of the module', async () =>
            {
                await builder.build(APPLICATIONS.MULTI_SEGMENT);

                expect(targetFileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_AUDIT,
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE
                ]);
            });

            it('should only write the common module for a segmented module without implementations', async () =>
            {
                await builder.build(APPLICATIONS.CLASS_SEGMENT);

                expect(targetFileSystem.filenames).toEqual([FILENAMES.ACCOUNT]);
            });

            it('should not write a segment module for a segment without implementations of the module', async () =>
            {
                await builder.build(APPLICATIONS.MIXED_SEGMENT);

                expect(targetFileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE
                ]);
            });
        });

        describe('errors', () =>
        {
            it('should throw a building module failed error when a module cannot be written', async () =>
            {
                const promise = builder.build(APPLICATIONS.INVALID);

                await expect(promise).rejects.toEqual(new BuildingModuleFailed(FILENAMES.OUTSIDE, new InvalidLocation(FILENAMES.OUTSIDE)));
            });
        });
    });
});
