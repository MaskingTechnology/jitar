
import { describe, expect, it } from 'vitest';

import { File, FileNotFound, ModuleNotLoaded } from '../src';

import { FILENAMES, SOURCING_MANAGERS, fileManager, importManager } from './fixtures';

const sourcingManager = SOURCING_MANAGERS.TEST;

describe('SourcingManager', () =>
{
    // The sourcing manager delegates to its file and import managers. These tests check the
    // delegation and the translation to relative locations. The sub-managers have their own specs.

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

        it('should return an empty list when no files match', async () =>
        {
            const filenames = await sourcingManager.filter(FILENAMES.INPUTS.UNKNOWN_PATTERN);

            expect(filenames).toHaveLength(0);
        });

        it('should return an empty list without patterns', async () =>
        {
            const filenames = await sourcingManager.filter();

            expect(filenames).toHaveLength(0);
        });

        // TODO: Add a test for overlapping patterns (REVIEW_RESULTS.md, BUG-05)
    });

    describe('.exists(filename)', () =>
    {
        it('should tell that an existing file exists', async () =>
        {
            const exists = await sourcingManager.exists(FILENAMES.INPUTS.EXISTING_FILE);

            expect(exists).toBeTruthy();
        });

        it('should tell that a non-existing file does not exist', async () =>
        {
            const exists = await sourcingManager.exists(FILENAMES.INPUTS.NON_EXISTING_FILE);

            expect(exists).toBeFalsy();
        });
    });

    describe('.read(filename)', () =>
    {
        it('should read the file', async () =>
        {
            const file = await sourcingManager.read(FILENAMES.INPUTS.EXISTING_FILE);

            expect(file).toBeInstanceOf(File);
            expect(file.location).toBe(FILENAMES.INPUTS.EXISTING_FILE);
            expect(file.type).toBe(FILENAMES.OUTPUTS.EXISTING_FILE_TYPE);
            expect(file.content).toEqual(FILENAMES.OUTPUTS.EXISTING_FILE_CONTENT);
        });

        it('should throw an error when the file does not exist', async () =>
        {
            const promise = sourcingManager.read(FILENAMES.INPUTS.NON_EXISTING_FILE);

            await expect(promise).rejects.toEqual(new FileNotFound(FILENAMES.INPUTS.NON_EXISTING_FILE));
        });
    });

    describe('.import(filename)', () =>
    {
        it('should import the module', async () =>
        {
            const module = await sourcingManager.import(FILENAMES.INPUTS.MODULE);

            expect(module.name).toBe(FILENAMES.OUTPUTS.MODULE_NAME);
        });

        it('should throw an error when the module cannot be loaded', async () =>
        {
            const promise = sourcingManager.import(FILENAMES.INPUTS.FAULTY_MODULE);

            await expect(promise).rejects.toBeInstanceOf(ModuleNotLoaded);
        });
    });
});
