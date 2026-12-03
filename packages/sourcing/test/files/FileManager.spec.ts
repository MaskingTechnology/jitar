
import { beforeEach, describe, expect, it } from 'vitest';

import { File, FileNotFound, InvalidLocation } from '../../src';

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
        describe('.normalizeLocation(location)', () =>
        {
            it('should convert backslashes to forward slashes', () =>
            {
                const location = posixFileManager.normalizeLocation(POSIX.INPUTS.BACKSLASH_FILE);

                expect(location).toBe(POSIX.OUTPUTS.BACKSLASH_FILE);
            });
        });

        describe('.getAbsoluteLocation(filename)', () =>
        {
            it('should return the absolute location from a relative path', () =>
            {
                const location = posixFileManager.getAbsoluteLocation(POSIX.INPUTS.RELATIVE_FILE);

                expect(location).toBe(POSIX.OUTPUTS.RELATIVE_FILE);
            });

            it('should return the absolute location from an absolute path', () =>
            {
                const location = posixFileManager.getAbsoluteLocation(POSIX.INPUTS.ABSOLUTE_FILE);

                expect(location).toBe(POSIX.OUTPUTS.NESTED_FILE);
            });

            it('should return the root location for the root itself', () =>
            {
                const location = posixFileManager.getAbsoluteLocation(POSIX.INPUTS.ROOT);

                expect(location).toBe(POSIX.OUTPUTS.ROOT);
            });

            it('should throw an error when a relative path is outside the root', () =>
            {
                const run = () => posixFileManager.getAbsoluteLocation(POSIX.INPUTS.OUTSIDE_FILE);

                expect(run).toThrow(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });

            it('should throw an error when an absolute path is outside the root', () =>
            {
                const run = () => posixFileManager.getAbsoluteLocation(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE);

                expect(run).toThrow(new InvalidLocation(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE));
            });
        });

        describe('.getRelativeLocation(filename)', () =>
        {
            it('should return the relative location from an absolute path', () =>
            {
                const location = posixFileManager.getRelativeLocation(POSIX.INPUTS.ABSOLUTE_FILE);

                expect(location).toBe(POSIX.OUTPUTS.RELATIVE_NESTED_FILE);
            });

            it('should return the relative location from a relative path', () =>
            {
                const location = posixFileManager.getRelativeLocation(POSIX.INPUTS.NESTED_FILE);

                expect(location).toBe(POSIX.OUTPUTS.RELATIVE_NESTED_FILE);
            });

            it('should throw an error when the path is outside the root', () =>
            {
                const run = () => posixFileManager.getRelativeLocation(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE);

                expect(run).toThrow(new InvalidLocation(POSIX.INPUTS.ABSOLUTE_OUTSIDE_FILE));
            });
        });

        describe('.getType(filename)', () =>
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

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.getContent(filename)', () =>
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

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.getContent(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.exists(filename)', () =>
        {
            it('should tell that an existing file exists', async () =>
            {
                const exists = await posixFileManager.exists(POSIX.INPUTS.RELATIVE_FILE);

                expect(exists).toBeTruthy();
            });

            it('should tell that an existing directory exists', async () =>
            {
                const exists = await posixFileManager.exists(POSIX.INPUTS.DIRECTORY);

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

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.isDirectory(filename)', () =>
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

                expect(run).toThrow(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.read(filename)', () =>
        {
            it('should read the file with its location, type and content', async () =>
            {
                const file = await posixFileManager.read(POSIX.INPUTS.RELATIVE_FILE);

                expect(file).toBeInstanceOf(File);
                expect(file.location).toBe(POSIX.INPUTS.RELATIVE_FILE);
                expect(file.type).toBe(POSIX.OUTPUTS.TEXT_TYPE);
                expect(file.content).toEqual(POSIX.OUTPUTS.RELATIVE_FILE_CONTENT);
            });

            it('should throw an error when the file does not exist', async () =>
            {
                const promise = posixFileManager.read(POSIX.INPUTS.NON_EXISTING_FILE);

                await expect(promise).rejects.toEqual(new FileNotFound(POSIX.INPUTS.NON_EXISTING_FILE));
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.read(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.write(filename, content)', () =>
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

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.copy(source, destination)', () =>
        {
            it('should copy the source file to the destination', async () =>
            {
                await posixFileManager.copy(POSIX.INPUTS.RELATIVE_FILE, POSIX.INPUTS.NEW_FILE);

                const content = await posixFileManager.getContent(POSIX.INPUTS.NEW_FILE);
                expect(content).toEqual(POSIX.OUTPUTS.RELATIVE_FILE_CONTENT);
            });

            it('should throw an error when the source is outside the root', async () =>
            {
                const promise = posixFileManager.copy(POSIX.INPUTS.OUTSIDE_FILE, POSIX.INPUTS.NEW_FILE);

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });

            it('should throw an error when the destination is outside the root', async () =>
            {
                const promise = posixFileManager.copy(POSIX.INPUTS.RELATIVE_FILE, POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.delete(filename)', () =>
        {
            it('should delete the file', async () =>
            {
                await posixFileManager.delete(POSIX.INPUTS.RELATIVE_FILE);

                const exists = await posixFileManager.exists(POSIX.INPUTS.RELATIVE_FILE);
                expect(exists).toBeFalsy();
            });

            it('should throw an error when the path is outside the root', async () =>
            {
                const promise = posixFileManager.delete(POSIX.INPUTS.OUTSIDE_FILE);

                await expect(promise).rejects.toEqual(new InvalidLocation(POSIX.INPUTS.OUTSIDE_FILE));
            });
        });

        describe('.filter(pattern)', () =>
        {
            it('should return the absolute locations of the matching files', async () =>
            {
                const filenames = await posixFileManager.filter(POSIX.INPUTS.TEXT_PATTERN);

                expect(filenames).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });

            it('should normalize the pattern before filtering', async () =>
            {
                const filenames = await posixFileManager.filter(POSIX.INPUTS.BACKSLASH_PATTERN);

                expect(filenames).toEqual(POSIX.OUTPUTS.AAA_FILES);
            });

            it('should return an empty list when no files match', async () =>
            {
                const filenames = await posixFileManager.filter(POSIX.INPUTS.UNKNOWN_PATTERN);

                expect(filenames).toHaveLength(0);
            });

            // TODO: Add a test that keeps patterns inside the root (REVIEW_RESULTS.md, SEC-03)
        });

        describe('.filterWithIgnores(pattern, ignorePatterns)', () =>
        {
            it('should leave out the files matching an ignore pattern', async () =>
            {
                const filenames = await posixFileManager.filterWithIgnores(POSIX.INPUTS.TEXT_PATTERN, [POSIX.INPUTS.AAA_PATTERN]);

                expect(filenames).toEqual(POSIX.OUTPUTS.TEXT_FILES_WITHOUT_AAA);
            });

            it('should return all matching files without ignore patterns', async () =>
            {
                const filenames = await posixFileManager.filterWithIgnores(POSIX.INPUTS.TEXT_PATTERN, []);

                expect(filenames).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });

            it('should return all matching files when the ignore patterns match nothing', async () =>
            {
                const filenames = await posixFileManager.filterWithIgnores(POSIX.INPUTS.TEXT_PATTERN, [POSIX.INPUTS.UNKNOWN_PATTERN]);

                expect(filenames).toEqual(POSIX.OUTPUTS.TEXT_FILES);
            });
        });
    });

    describe('Windows', () =>
    {
        describe('.normalizeLocation(location)', () =>
        {
            it('should convert backslashes to forward slashes', () =>
            {
                const location = windowsFileManager.normalizeLocation(WINDOWS.INPUTS.BACKSLASH_LOCATION);

                expect(location).toBe(WINDOWS.OUTPUTS.BACKSLASH_LOCATION);
            });
        });

        describe('.getAbsoluteLocation(filename)', () =>
        {
            it('should return the normalized location from an absolute path', () =>
            {
                const location = windowsFileManager.getAbsoluteLocation(WINDOWS.INPUTS.ABSOLUTE_FILE);

                expect(location).toBe(WINDOWS.OUTPUTS.ABSOLUTE_FILE);
            });

            it('should throw an error when the path has a different drive letter', () =>
            {
                const run = () => windowsFileManager.getAbsoluteLocation(WINDOWS.INPUTS.OTHER_DRIVE_FILE);

                expect(run).toThrow(new InvalidLocation(WINDOWS.INPUTS.OTHER_DRIVE_FILE));
            });
        });

        describe('.getRelativeLocation(filename)', () =>
        {
            it('should return the relative location from an absolute path', () =>
            {
                const location = windowsFileManager.getRelativeLocation(WINDOWS.INPUTS.ABSOLUTE_FILE);

                expect(location).toBe(WINDOWS.OUTPUTS.RELATIVE_FILE);
            });

            it('should throw an error when the path has a different drive letter', () =>
            {
                const run = () => windowsFileManager.getRelativeLocation(WINDOWS.INPUTS.OTHER_DRIVE_FILE);

                expect(run).toThrow(new InvalidLocation(WINDOWS.INPUTS.OTHER_DRIVE_FILE));
            });
        });
    });
});
