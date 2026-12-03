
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

    describe('.exists(path)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.exists(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.glob(rootPath, pattern)', () =>
    {
        it('should return an empty list', async () =>
        {
            const paths = await fileSystem.glob(REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.PATTERN);

            expect(paths).toHaveLength(0);
        });
    });

    describe('.isAbsolute(path)', () =>
    {
        it('should tell that a path starting with a slash is absolute', () =>
        {
            const isAbsolute = fileSystem.isAbsolute(REMOTE.INPUTS.ABSOLUTE_FILE);

            expect(isAbsolute).toBeTruthy();
        });

        it('should tell that a path without a leading slash is not absolute', () =>
        {
            const isAbsolute = fileSystem.isAbsolute(REMOTE.INPUTS.FILE);

            expect(isAbsolute).toBeFalsy();
        });
    });

    describe('.isDirectory(path)', () =>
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
            const path = fileSystem.join(REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.FILE);

            expect(path).toBe(REMOTE.OUTPUTS.JOINED_FILE);
        });

        it('should leave out empty paths', () =>
        {
            const path = fileSystem.join(REMOTE.INPUTS.EMPTY, REMOTE.INPUTS.LOCATION, REMOTE.INPUTS.BLANK, REMOTE.INPUTS.FILE);

            expect(path).toBe(REMOTE.OUTPUTS.JOINED_FILE);
        });
    });

    describe('.read(path)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.read(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.resolve(path)', () =>
    {
        it('should return the path as is', () =>
        {
            const path = fileSystem.resolve(REMOTE.INPUTS.FILE);

            expect(path).toBe(REMOTE.INPUTS.FILE);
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

    describe('.toPosixPath(path)', () =>
    {
        it('should return the path as is', () =>
        {
            const path = fileSystem.toPosixPath(REMOTE.INPUTS.FILE);

            expect(path).toBe(REMOTE.INPUTS.FILE);
        });
    });

    describe('.mimeType(path)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.mimeType(REMOTE.INPUTS.FILE);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });

    describe('.write(path, content)', () =>
    {
        it('should throw an error because remote files are not supported', () =>
        {
            const run = () => fileSystem.write(REMOTE.INPUTS.FILE, REMOTE.INPUTS.CONTENT);

            expect(run).toThrow(new RemoteFilesNotSupported());
        });
    });
});
