
import path from 'node:path';

import type { FileSystem } from '../../../src';

export type TestFileSystemConfiguration =
{
    root: string;
    files: Record<string, string>; // Relative location -> content
    directories: string[]; // Relative locations
    unreadable: string[]; // Relative locations of files that exist, but cannot be read
    patterns: Record<string, string[]>; // Pattern -> relative locations
    mimeTypes: Record<string, string>; // Extension -> mime type
};

// In-memory file system that works the same on every machine,
// so POSIX and Windows paths can be tested on any platform.

export default class TestFileSystem implements FileSystem
{
    readonly #configuration: TestFileSystemConfiguration;
    readonly #files = new Map<string, Buffer>();
    readonly #directories = new Set<string>();

    constructor(configuration: TestFileSystemConfiguration)
    {
        this.#configuration = configuration;

        this.reset();
    }

    reset(): void
    {
        const { root, files, directories } = this.#configuration;

        this.#files.clear();
        this.#directories.clear();

        for (const [location, content] of Object.entries(files))
        {
            this.#files.set(this.join(root, location), Buffer.from(content));
        }

        for (const location of directories)
        {
            this.#directories.add(this.join(root, location));
        }
    }

    async copy(source: string, destination: string): Promise<void>
    {
        const content = this.#files.get(source);

        if (content === undefined)
        {
            throw new Error(`Test file system has no file '${source}'`);
        }

        this.#files.set(destination, content);
    }

    async delete(location: string): Promise<void>
    {
        this.#files.delete(location);
    }

    async exists(location: string): Promise<boolean>
    {
        return this.#files.has(location) || this.#directories.has(location);
    }

    async filter(location: string, pattern: string): Promise<string[]>
    {
        const filenames = this.#configuration.patterns[pattern] ?? [];

        return filenames.map(filename => this.join(location, filename));
    }

    isAbsolute(location: string): boolean
    {
        if (location.charAt(0) === '/') return true; // POSIX root on POSIX machines
        if (location.charAt(0) === '\\') return true; // POSIX root on Windows machines
        if (location.charAt(1) === ':') return true; // Windows root on any machine

        return false;
    }

    isDirectory(location: string): boolean
    {
        return this.#directories.has(location);
    }

    join(...paths: string[]): string
    {
        return path.posix.join(...paths);
    }

    async read(location: string): Promise<Buffer>
    {
        const content = this.#files.get(location);

        if (content === undefined)
        {
            throw new Error(`Test file system has no file '${location}'`);
        }

        const relativeLocation = this.relative(this.#configuration.root, location);

        if (this.#configuration.unreadable.includes(relativeLocation))
        {
            // Mimics the Node.js error, which contains the absolute location
            throw new Error(`EACCES: permission denied, open '${location}'`);
        }

        return content;
    }

    resolve(location: string): string
    {
        return this.isAbsolute(location) ? location : this.join(this.#configuration.root, location);
    }

    relative(from: string, to: string): string
    {
        if (from.charAt(1) === ':' && to.charAt(1) === ':' && from.charAt(0) !== to.charAt(0))
        {
            // Windows paths, with a drive letter change
            // Node returns the 'to' path in this situation

            return to;
        }

        return path.posix.relative(this.normalize(from), this.normalize(to));
    }

    normalize(location: string): string
    {
        return location.replaceAll('\\', '/');
    }

    async mimeType(location: string): Promise<string | undefined>
    {
        const extension = path.posix.extname(location);

        return this.#configuration.mimeTypes[extension];
    }

    async write(location: string, content: string): Promise<void>
    {
        this.#files.set(location, Buffer.from(content));
    }
}
