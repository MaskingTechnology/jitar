
import { beforeEach, describe, expect, it } from 'vitest';

import { InvalidLocation } from '@jitar/sourcing';

import BuildingModuleFailed from '../../../src/target/module/errors/BuildingModuleFailed';

import { APPLICATIONS, BUILDERS, FILENAMES, OUTPUTS, fileSystem } from './fixtures';

const builder = BUILDERS.GENERAL;

beforeEach(() =>
{
    fileSystem.clear();
});

describe('target/module/Builder', () =>
{
    describe('.build(application)', () =>
    {
        describe('unsegmented modules', () =>
        {
            it('should not write any module for an application without modules', async () =>
            {
                await builder.build(APPLICATIONS.EMPTY);

                expect(fileSystem.filenames).toHaveLength(0);
            });

            it('should only write the common module for an unsegmented module', async () =>
            {
                await builder.build(APPLICATIONS.UNSEGMENTED);

                expect(fileSystem.filenames).toEqual([FILENAMES.GREETING]);
                expect(fileSystem.getContent(FILENAMES.GREETING)).toBe(OUTPUTS.GREETING_COMMON);
            });
        });

        describe('segmented modules', () =>
        {
            it('should write the common, segment and remote modules for modules with implementations', async () =>
            {
                await builder.build(APPLICATIONS.SINGLE_SEGMENT);

                expect(fileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE,
                    FILENAMES.TRANSFER_BANK,
                    FILENAMES.TRANSFER,
                    FILENAMES.TRANSFER_REMOTE,
                    FILENAMES.PAGE
                ]);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT)).toBe(OUTPUTS.ACCOUNT_LOCAL);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT_BANK)).toBe(OUTPUTS.ACCOUNT_LOCAL);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT_REMOTE)).toBe(OUTPUTS.ACCOUNT_REMOTE);
                expect(fileSystem.getContent(FILENAMES.TRANSFER_REMOTE)).toBe(OUTPUTS.TRANSFER_REMOTE);
            });

            it('should rewrite imports within a segment module to the segment module of the same segment', async () =>
            {
                await builder.build(APPLICATIONS.SINGLE_SEGMENT);

                expect(fileSystem.getContent(FILENAMES.TRANSFER_BANK)).toBe(OUTPUTS.TRANSFER_BANK);
            });

            it('should rewrite imports of segmented implementations in common modules to the remote module', async () =>
            {
                await builder.build(APPLICATIONS.SINGLE_SEGMENT);

                expect(fileSystem.getContent(FILENAMES.TRANSFER)).toBe(OUTPUTS.TRANSFER_COMMON);
                expect(fileSystem.getContent(FILENAMES.PAGE)).toBe(OUTPUTS.PAGE_COMMON);
            });

            it('should write a segment module for every segment that has implementations of the module', async () =>
            {
                await builder.build(APPLICATIONS.MULTI_SEGMENT);

                expect(fileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_AUDIT,
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE
                ]);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT_AUDIT)).toBe(OUTPUTS.ACCOUNT_LOCAL);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT_BANK)).toBe(OUTPUTS.ACCOUNT_LOCAL);
            });

            it('should write a single remote module for implementations shared by multiple segments', async () =>
            {
                await builder.build(APPLICATIONS.MULTI_SEGMENT);

                expect(fileSystem.getContent(FILENAMES.ACCOUNT_REMOTE)).toBe(OUTPUTS.ACCOUNT_REMOTE);
            });

            it('should only write the common module for a segmented module without implementations', async () =>
            {
                await builder.build(APPLICATIONS.CLASS_SEGMENT);

                expect(fileSystem.filenames).toEqual([FILENAMES.ACCOUNT]);
                expect(fileSystem.getContent(FILENAMES.ACCOUNT)).toBe(OUTPUTS.ACCOUNT_LOCAL);
            });

            it('should not write a segment module for a segment without implementations of the module', async () =>
            {
                await builder.build(APPLICATIONS.MIXED_SEGMENT);

                expect(fileSystem.filenames).toEqual([
                    FILENAMES.ACCOUNT_BANK,
                    FILENAMES.ACCOUNT,
                    FILENAMES.ACCOUNT_REMOTE
                ]);
                expect(fileSystem.filenames).not.toContain(FILENAMES.ACCOUNT_REPORTING);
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
