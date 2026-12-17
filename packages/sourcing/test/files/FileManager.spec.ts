
import { beforeEach, describe, expect, it } from 'vitest';

import { File, FileNotFound, InvalidPath } from '../../src';
import FileNotRead from '../../src/files/errors/FileNotRead';

import { FILE_MANAGERS, FILE_SYSTEMS, PATHS } from './fixtures';

const posixFileSystem = FILE_SYSTEMS.POSIX;
const posixFileManager = FILE_MANAGERS.POSIX;
const windowsFileManager = FILE_MANAGERS.WINDOWS;

const POSIX = PATHS.POSIX;
const WINDOWS = PATHS.WINDOWS;

describe('files/FileManager', () =>
{
    // The file manager is tested with an in-memory file system. This keeps the tests
    // independent of the machine, and tests the validation and decision logic only.

    beforeEach(() =>
    {
        posixFileSystem.reset();
    });

    describe('POSIX', () =>
    {
        describe('.toPosixPath(path)', () =>
        {
            it('should convert backslashes to forward slashes', () =>
            {
                const path = posixFileManager.toPosixPath(POSIX.INPUTS.BACKSLASH_FILE);

                expect(path).toBe(POSIX.OUTPUTS.BACKSLASH_FILE);
            });
        });

        describe('.getAbsolutePath(path)', () =>
        {
            it('should return the absolute path from a relative path', () =>
            {
                const path = posixFileManager.getAbsolutePath(POSIX.INPUTS.RELATIVE_FILE);

                expect(path).toBe(POSIX.OUTPUTS.RELATIVE_FILE);
            });

            it('should return the absolute path from an absolute path', () =>
            {
                const path = posixFileManager.getAbsolutePath(POSIX.INPUTS.ABSOLUTE_FILE);

                expect(path).toBe(POSIX.OUTPUTS.NESTED_FILE);
            });

            it('should return the root path for the root itself', () =>
            {
                const path = posixFileManager.getAbsolutePath(POSIX.INPUTS.ROOT);

                expect(path).toBe(POSIX.OUTPUTS.ROOT);
            });

            it('should throw an error when a relative path is outside the root', () =>
            {
                const run = () => posixFileManager.getAbsolutePath(POSIX.INPUTS.OUTSIDE_FILE);

                expect(run).toThrow(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });

            it('should throw an error when an absolute path is outside the root', () =>
            {
                const run = () => posixFileManager.getAbsolutePath(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE);

                expect(run).toThrow(new InvalidPath(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE));
            });
        });

        describe('.getRelativePath(path)', () =>
        {
            it('should return the relative path from an absolute path', () =>
            {
                const path = posixFileManager.getRelativePath(POSIX.INPUTS.ABSOLUTE_FILE);

                expect(path).toBe(POSIX.OUTPUTS.RELATIVE_NESTED_FILE);
            });

            it('should return the relative path from a relative path', () =>
            {
                const path = posixFileManager.getRelativePath(POSIX.INPUTS.NESTED_FILE);

                expect(path).toBe(POSIX.OUTPUTS.RELATIVE_NESTED_FILE);
            });

            it('should throw an error when the path is outside the root', () =>
            {
                const run = () => posixFileManager.getRelativePath(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE);

                expect(run).toThrow(new InvalidPath(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE));
            });
        });

        describe('.getType(path)', () =>
        {
            it('should return the mime type of the file', async () =>
            {
                const type = await posixFileManager.getType(POSIX.INPUTS.RELATIVE_FILE);

                expect(type).toBe(POSIX.OUTPUTS.TEXT_TYPE);
            });

            it('should return the default mime type when the file type is unknown', async () =>
            {
                const type = await posixFileManager.getType(POSIX.INPUTS.UNKNOWN_TYPE_FILE);

                expect(type).toBe(POSIX.OUTPUTS.DEFAULT_TYPE);
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.getType(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.getContent(path)', () =>
        {
            it('should return the content of the file', async () =>
            {
                const content = await posixFileManager.getContent(POSIX.INPUTS.RELATIVE_FILE);

                expect(content).toEqual(POSIX.OUTPUTS.RELATIVE_FILE_CONTENT);
            });

            it('should throw an error when the file does not exist', async () =>
            {
                const promise = posixFileManager.getContent(POSIX.INPUTS.NON_EXISTING_FILE);

                await expect(promise).rejects.toEqual(new FileNotFound(POSIX.INPUTS.NON_EXISTING_FILE));
            });

            it('should throw an error when the path is a directory', async () =>
            {
                const promise = posixFileManager.getContent(POSIX.INPUTS.DIRECTORY);

                await expect(promise).rejects.toEqual(new FileNotFound(POSIX.INPUTS.DIRECTORY));
            });

            it('should throw an error without the absolute path when the file cannot be read', async () =>
            {
                const promise = posixFileManager.getContent(POSIX.INPUTS.UNREADABLE_FILE);

                await expect(promise).rejects.toEqual(new FileNotRead(POSIX.INPUTS.UNREADABLE_FILE));
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.getContent(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.exists(path)', () =>
        {
            it('should tell that an existing file exists', async () =>
            {
                const exists = await posixFileManager.exists(POSIX.INPUTS.RELATIVE_FILE);

                expect(exists).toBeTruthy();
            });

            it('should tell that a non-existing file does not exist', async () =>
            {
                const exists = await posixFileManager.exists(POSIX.INPUTS.NON_EXISTING_FILE);

                expect(exists).toBeFalsy();
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.exists(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.isDirectory(path)', () =>
        {
            it('should tell that a directory is a directory', () =>
            {
                const isDirectory = posixFileManager.isDirectory(POSIX.INPUTS.DIRECTORY);

                expect(isDirectory).toBeTruthy();
            });

            it('should tell that a file is not a directory', () =>
            {
                const isDirectory = posixFileManager.isDirectory(POSIX.INPUTS.RELATIVE_FILE);

                expect(isDirectory).toBeFalsy();
            });

            it('should throw an error when the path is outside the root', () =>
            {
                const run = () => posixFileManager.isDirectory(POSIX.INPUTS.OUTSIDE_FILE);

                expect(run).toThrow(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.read(path)', () =>
        {
            it('should read the file with its path, type and content', async () =>
            {
                const file = await posixFileManager.read(POSIX.INPUTS.RELATIVE_FILE);

                expect(file).toBeInstanceOf(File);
                expect(file.path).toBe(POSIX.INPUTS.RELATIVE_FILE);
                expect(file.type).toBe(POSIX.OUTPUTS.TEXT_TYPE);
                expect(file.content).toEqual(POSIX.OUTPUTS.RELATIVE_FILE_CONTENT);
            });

            // The errors come from getType and getContent, and are tested there.
        });

        describe('.write(path, content)', () =>
        {
            it('should write the content to the file', async () =>
            {
                await posixFileManager.write(POSIX.INPUTS.NEW_FILE, POSIX.OUTPUTS.NEW_FILE_CONTENT);

                const content = await posixFileManager.getContent(POSIX.INPUTS.NEW_FILE);
                expect(content.toString()).toBe(POSIX.OUTPUTS.NEW_FILE_CONTENT);
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.write(POSIX.INPUTS.OUTSIDE_FILE, POSIX.OUTPUTS.NEW_FILE_CONTENT);

                await expect(promise).rejects.toEqual(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.glob(pattern)', () =>
        {
            it('should return the absolute paths of the matching files', async () =>
            {
                const paths = await posixFileManager.glob(POSIX.INPUTS.TEXT_PATTERN);

                expect(paths).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });

            it('should convert the pattern to POSIX before globbing', async () =>
            {
                const paths = await posixFileManager.glob(POSIX.INPUTS.BACKSLASH_PATTERN);

                expect(paths).toEqual(POSIX.OUTPUTS.AAA_FILES);
            });

            it('should return an empty list when no files match', async () =>
            {
                const paths = await posixFileManager.glob(POSIX.INPUTS.UNKNOWN_PATTERN);

                expect(paths).toHaveLength(0);
            });

            it('should not return files outside the root', async () =>
            {
                const paths = await posixFileManager.glob(POSIX.INPUTS.OUTSIDE_PATTERN);

                expect(paths).toEqual(POSIX.OUTPUTS.INSIDE_FILES);
            });
        });

        describe('.globWithIgnores(pattern, ignorePatterns)', () =>
        {
            it('should leave out the files matching an ignore pattern', async () =>
            {
                const paths = await posixFileManager.globWithIgnores(POSIX.INPUTS.TEXT_PATTERN, [POSIX.INPUTS.AAA_PATTERN]);

                expect(paths).toEqual(POSIX.OUTPUTS.TEXT_FILES_WITHOUT_AAA);
            });

            it('should return all matching files without ignore patterns', async () =>
            {
                const paths = await posixFileManager.globWithIgnores(POSIX.INPUTS.TEXT_PATTERN, []);

                expect(paths).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });

            it('should return all matching files when the ignore patterns match nothing', async () =>
            {
                const paths = await posixFileManager.globWithIgnores(POSIX.INPUTS.TEXT_PATTERN, [POSIX.INPUTS.UNKNOWN_PATTERN]);

                expect(paths).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });
        });

        describe('.matchesGlob(path, patterns)', () =>
        {
            it('should match a path with one of the patterns', () =>
            {
                const matches = posixFileManager.matchesGlob('aaa/file2.txt', [POSIX.INPUTS.UNKNOWN_PATTERN, POSIX.INPUTS.AAA_PATTERN]);

                expect(matches).toBeTruthy();
            });

            it('should convert the pattern to POSIX before matching', () =>
            {
                const matches = posixFileManager.matchesGlob('aaa/file2.txt', [POSIX.INPUTS.BACKSLASH_PATTERN]);

                expect(matches).toBeTruthy();
            });

            it('should not match a path that fits none of the patterns', () =>
            {
                const matches = posixFileManager.matchesGlob('bbb/file3.txt', [POSIX.INPUTS.AAA_PATTERN]);
                const matchesNothing = posixFileManager.matchesGlob('bbb/file3.txt', []);

                expect(matches).toBeFalsy();
                expect(matchesNothing).toBeFalsy();
            });

            it('should throw an error when the path is outside the root', () =>
            {
                const run = () => posixFileManager.matchesGlob(POSIX.INPUTS.OUTSIDE_FILE, []);

                expect(run).toThrow(new InvalidPath(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });
    });

    describe('Windows', () =>
    {
        describe('.getAbsolutePath(path)', () =>
        {
            it('should return the POSIX path from an absolute path', () =>
            {
                const path = windowsFileManager.getAbsolutePath(WINDOWS.INPUTS.ABSOLUTE_FILE);

                expect(path).toBe(WINDOWS.OUTPUTS.ABSOLUTE_FILE);
            });

            it('should throw an error when the path has a different drive letter', () =>
            {
                const run = () => windowsFileManager.getAbsolutePath(WINDOWS.INPUTS.OTHER_DRIVE_FILE);

                expect(run).toThrow(new InvalidPath(WINDOWS.INPUTS.OTHER_DRIVE_FILE));
            });
        });

        describe('.getRelativePath(path)', () =>
        {
            it('should return the relative path from an absolute path', () =>
            {
                const path = windowsFileManager.getRelativePath(WINDOWS.INPUTS.ABSOLUTE_FILE);

                expect(path).toBe(WINDOWS.OUTPUTS.RELATIVE_FILE);
            });

            it('should throw an error when the path has a different drive letter', () =>
            {
                const run = () => windowsFileManager.getRelativePath(WINDOWS.INPUTS.OTHER_DRIVE_FILE);

                expect(run).toThrow(new InvalidPath(WINDOWS.INPUTS.OTHER_DRIVE_FILE));
            });
        });
    });
});
