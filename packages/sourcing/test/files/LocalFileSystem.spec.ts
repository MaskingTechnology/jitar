
import { describe, expect, it } from 'vitest';

import LocalFileSystem from '../../src/files/LocalFileSystem';

import { PATHS } from './fixtures';

const fileSystem = new LocalFileSystem();

const LOCAL = PATHS.LOCAL;

describe('files/LocalFileSystem', () =>
{
    // Most methods are direct calls to Node.js or third-party libraries, and are not tested.
    // Only the methods that add logic of their own are tested, using the real application fixture.

    describe('.exists(path)', () =>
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

    describe('.isDirectory(path)', () =>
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

        it('should tell that a non-existing path is not a directory', () =>
        {
            const isDirectory = fileSystem.isDirectory(LOCAL.INPUTS.NON_EXISTING_FILE);

            expect(isDirectory).toBeFalsy();
        });
    });

    describe('.glob(rootPath, pattern)', () =>
    {
        it('should only return files, not directories', async () =>
        {
            const paths = await fileSystem.glob(LOCAL.INPUTS.APPLICATION, LOCAL.INPUTS.ALL_PATTERN);

            expect(paths.sort()).toEqual(LOCAL.OUTPUTS.ALL_FILES);
        });

        it('should not interpret glob characters in the root path', async () =>
        {
            const paths = await fileSystem.glob(LOCAL.INPUTS.GLOB_CHARACTERS_ROOT, LOCAL.INPUTS.ALL_PATTERN);

            expect(paths).toEqual(LOCAL.OUTPUTS.GLOB_CHARACTERS_FILES);
        });
    });

    describe('.matchesGlob(path, pattern)', () =>
    {
        it('should match a path that does not exist', () =>
        {
            const matchesFolder = fileSystem.matchesGlob('app/components/missing.js', 'app/**/*');
            const matchesDotFolder = fileSystem.matchesGlob('app/components/missing.js', './app/**/*');
            const matchesExtension = fileSystem.matchesGlob('domain/missing.mock.js', '**/*.mock.js');

            expect(matchesFolder).toBeTruthy();
            expect(matchesDotFolder).toBeTruthy();
            expect(matchesExtension).toBeTruthy();
        });

        it('should not match a path that does not fit the pattern', () =>
        {
            const matchesPrefix = fileSystem.matchesGlob('application/missing.js', 'app/**/*');
            const matchesExtension = fileSystem.matchesGlob('domain/missing.js', '**/*.mock.js');

            expect(matchesPrefix).toBeFalsy();
            expect(matchesExtension).toBeFalsy();
        });
    });

    describe('.toPosixPath(path)', () =>
    {
        it('should convert backslashes to forward slashes', () =>
        {
            const path = fileSystem.toPosixPath(LOCAL.INPUTS.BACKSLASH_PATH);

            expect(path).toBe(LOCAL.OUTPUTS.BACKSLASH_PATH);
        });
    });

    describe('.mimeType(path)', () =>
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
