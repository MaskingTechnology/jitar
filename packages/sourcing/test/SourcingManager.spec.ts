
import { describe, expect, it } from 'vitest';

import { FILENAMES, SOURCING_MANAGERS, fileManager, importManager } from './fixtures';

const sourcingManager = SOURCING_MANAGERS.TEST;

describe('SourcingManager', () =>
{
    // The sourcing manager delegates to its file and import managers. The delegating methods only
    // get one test to check the wiring; their behavior is tested in the specs of the sub-managers.

    describe('.fileManager', () =>
    {
        it('should return the file manager', () =>
        {
            const result = sourcingManager.fileManager;

            expect(result).toBe(fileManager);
        });
    });

    describe('.importManager', () =>
    {
        it('should return the import manager', () =>
        {
            const result = sourcingManager.importManager;

            expect(result).toBe(importManager);
        });
    });

    describe('.filter(...patterns)', () =>
    {
        it('should return the relative locations of the files matching a pattern', async () =>
        {
            const filenames = await sourcingManager.filter(FILENAMES.INPUTS.TEXT_PATTERN);

            expect(filenames).toEqual(FILENAMES.OUTPUTS.TEXT_FILES);
        });

        it('should return the relative locations of the files matching multiple patterns', async () =>
        {
            const filenames = await sourcingManager.filter(FILENAMES.INPUTS.TEXT_PATTERN, FILENAMES.INPUTS.JSON_PATTERN);

            expect(filenames).toEqual(FILENAMES.OUTPUTS.TEXT_AND_JSON_FILES);
        });

        it('should return an empty list without patterns', async () =>
        {
            const filenames = await sourcingManager.filter();

            expect(filenames).toHaveLength(0);
        });

        it('should return each file once for overlapping patterns', async () =>
        {
            const filenames = await sourcingManager.filter(FILENAMES.INPUTS.TEXT_PATTERN, FILENAMES.INPUTS.AAA_PATTERN);

            expect(filenames).toEqual(FILENAMES.OUTPUTS.TEXT_FILES);
        });
    });

    describe('.exists(filename)', () =>
    {
        it('should delegate to the file manager', async () =>
        {
            const exists = await sourcingManager.exists(FILENAMES.INPUTS.EXISTING_FILE);

            expect(exists).toBeTruthy();
        });
    });

    describe('.read(filename)', () =>
    {
        it('should delegate to the file manager', async () =>
        {
            const file = await sourcingManager.read(FILENAMES.INPUTS.EXISTING_FILE);

            expect(file.content).toEqual(FILENAMES.OUTPUTS.EXISTING_FILE_CONTENT);
        });
    });

    describe('.import(filename)', () =>
    {
        it('should delegate to the import manager', async () =>
        {
            const module = await sourcingManager.import(FILENAMES.INPUTS.MODULE);

            expect(module.name).toBe(FILENAMES.OUTPUTS.MODULE_NAME);
        });
    });
});
