
import { describe, expect, it } from 'vitest';

import type { FileSystem } from '../../src';
import RemoteFilesNotSupported from '../../src/files/errors/RemoteFilesNotSupported';
import RemoteFileSystem from '../../src/files/RemoteFileSystem';

import { PATHS } from './fixtures';

// Typed as the interface, because the refusing methods leave out its parameters.
const fileSystem: FileSystem = new RemoteFileSystem();

const REMOTE = PATHS.REMOTE;

describe('files/RemoteFileSystem', () =>
{
    // The remote file system is a placeholder that refuses all I/O operations.
    // Only the path helpers are implemented, so a remote file manager can be created.

    describe('.copy(source, destination)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.copy(REMOTE.INPUTS.FILE, REMOTE.INPUTS.OTHER_FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.delete(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.delete(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.exists(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.exists(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.filter(location, pattern)', () =>
    {
        it('should return an empty list', async () =>
        {
            const filenames = await fileSystem.filter(REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.PATTERN);

            expect(filenames).toHaveLength(0);
        });
    });

    describe('.isAbsolute(location)', () =>
    {
        it('should tell that a location starting with a slash is absolute', () =>
        {
            const isAbsolute = fileSystem.isAbsolute(REMOTE.INPUTS.ABSOLUTE_FILE);

            expect(isAbsolute).toBeTruthy();
        });

        it('should tell that a location without a leading slash is not absolute', () =>
        {
            const isAbsolute = fileSystem.isAbsolute(REMOTE.INPUTS.FILE);

            expect(isAbsolute).toBeFalsy();
        });
    });

    describe('.isDirectory(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.isDirectory(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.join(...paths)', () =>
    {
        it('should join the paths with a slash', () =>
        {
            const location = fileSystem.join(REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.FILE);

            expect(location).toBe(REMOTE.OUTPUTS.JOINED_FILE);
        });

        it('should leave out empty paths', () =>
        {
            const location = fileSystem.join(REMOTE.INPUTS.EMPTY, REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.BLANK, REMOTE.INPUTS.FILE);

            expect(location).toBe(REMOTE.OUTPUTS.JOINED_FILE);
        });
    });

    describe('.read(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.read(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.resolve(location)', () =>
    {
        it('should return the location as is', () =>
        {
            const location = fileSystem.resolve(REMOTE.INPUTS.FILE);

            expect(location).toBe(REMOTE.INPUTS.FILE);
        });
    });

    describe('.relative(from, to)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.relative(REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.normalize(location)', () =>
    {
        it('should return the location as is', () =>
        {
            const location = fileSystem.normalize(REMOTE.INPUTS.FILE);

            expect(location).toBe(REMOTE.INPUTS.FILE);
        });
    });

    describe('.mimeType(location)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.mimeType(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.write(location, content)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.write(REMOTE.INPUTS.FILE, REMOTE.INPUTS.CONTENT);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });
});
