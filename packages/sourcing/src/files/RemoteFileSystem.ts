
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

    copy(): Promise<void>
    {
        throw new RemoteFilesNotSupported();
    }

    delete(): Promise<void>
    {
        throw new RemoteFilesNotSupported();
    }

    exists(): Promise<boolean>
    {
        throw new RemoteFilesNotSupported();
    }

    async filter(): Promise<string[]>
    {
        return [];
    }

    isAbsolute(location: string): boolean
    {
        return location.startsWith('/');    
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

    resolve(location: string): string
    {
        return location;
    }

    relative(): string
    {
        throw new RemoteFilesNotSupported();
    }

    normalize(location: string): string
    {
        return location;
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
