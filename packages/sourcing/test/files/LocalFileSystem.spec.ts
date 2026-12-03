
import { describe, expect, it } from 'vitest';

import LocalFileSystem from '../../src/files/LocalFileSystem';

import { PATHS } from './fixtures';

const fileSystem = new LocalFileSystem();

const LOCAL = PATHS.LOCAL;

describe('files/LocalFileSystem', () =>
{
    // Most methods are direct calls to Node.js or third-party libraries, and are not tested.
    // Only the methods that add logic of their own are tested, using the real application fixture.

    describe('.exists(location)', () =>
    {
        it('should tell that an existing file exists', async () =>
        {
            const exists = await fileSystem.exists(LOCAL.INPUTS.EXISTING_FILE);

            expect(exists).toBeTruthy();
        });

        it('should tell that a non-existing file does not exist', async () =>
        {
            const exists = await fileSystem.exists(LOCAL.INPUTS.NON_EXISTING_FILE);

            expect(exists).toBeFalsy();
        });
    });

    describe('.isDirectory(location)', () =>
    {
        it('should tell that a directory is a directory', () =>
        {
            const isDirectory = fileSystem.isDirectory(LOCAL.INPUTS.DIRECTORY);

            expect(isDirectory).toBeTruthy();
        });

        it('should tell that a file is not a directory', () =>
        {
            const isDirectory = fileSystem.isDirectory(LOCAL.INPUTS.EXISTING_FILE);

            expect(isDirectory).toBeFalsy();
        });

        it('should tell that a non-existing location is not a directory', () =>
        {
            const isDirectory = fileSystem.isDirectory(LOCAL.INPUTS.NON_EXISTING_FILE);

            expect(isDirectory).toBeFalsy();
        });
    });

    describe('.filter(location, pattern)', () =>
    {
        it('should only return files, not directories', async () =>
        {
            const locations = await fileSystem.filter(LOCAL.INPUTS.APPLICATION, LOCAL.INPUTS.ALL_PATTERN);

            expect(locations.sort()).toEqual(LOCAL.OUTPUTS.ALL_FILES);
        });

        it('should not interpret glob characters in the location', async () =>
        {
            const locations = await fileSystem.filter(LOCAL.INPUTS.GLOB_CHARACTERS_LOCATION, LOCAL.INPUTS.ALL_PATTERN);

            expect(locations).toEqual(LOCAL.OUTPUTS.GLOB_CHARACTERS_FILES);
        });
    });

    describe('.normalize(location)', () =>
    {
        it('should convert backslashes to forward slashes', () =>
        {
            const location = fileSystem.normalize(LOCAL.INPUTS.BACKSLASH_LOCATION);

            expect(location).toBe(LOCAL.OUTPUTS.BACKSLASH_LOCATION);
        });
    });

    describe('.mimeType(location)', () =>
    {
        it('should return the mime type of a known file type', async () =>
        {
            const type = await fileSystem.mimeType(LOCAL.INPUTS.TEXT_FILE);

            expect(type).toBe(LOCAL.OUTPUTS.TEXT_TYPE);
        });

        it('should return undefined for an unknown file type', async () =>
        {
            const type = await fileSystem.mimeType(LOCAL.INPUTS.UNKNOWN_TYPE_FILE);

            expect(type).toBeUndefined();
        });
    });
});
