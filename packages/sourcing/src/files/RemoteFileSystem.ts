
import RemoteFilesNotSupported from './errors/RemoteFilesNotSupported';
import type FileSystem from './interfaces/FileSystem';

export default class RemoteFileSystem implements FileSystem
{
    // This is a placeholder class for remote file systems.
    // Its current role is basically saying no to all requests.

    // If we ever want to allow a remote file system, we need to
    // implement an interface for multi-protocol implementations.

    // Methods that refuse a request leave out the parameters of the
    // interface, because they don't use them.

    exists(): Promise<boolean>
    {
        throw new RemoteFilesNotSupported();
    }

    async glob(): Promise<string[]>
    {
        return [];
    }

    matchesGlob(): boolean
    {
        return false;
    }

    isAbsolute(path: string): boolean
    {
        return path.startsWith('/');    
    }

    isDirectory(): boolean
    {
        throw new RemoteFilesNotSupported();
    }

    join(...paths: string[]): string
    {
        const nonEmptyPaths = paths.filter(path => path.trim() !== '');

        return nonEmptyPaths.join('/');
    }

    read(): Promise<Buffer>
    {
        throw new RemoteFilesNotSupported();
    }

    resolve(path: string): string
    {
        return path;
    }

    relative(): string
    {
        throw new RemoteFilesNotSupported();
    }

    toPosixPath(path: string): string
    {
        return path;
    }

    mimeType(): Promise<string | undefined>
    {
        throw new RemoteFilesNotSupported();
    }

    write(): Promise<void>
    {
        throw new RemoteFilesNotSupported();
    }
}
