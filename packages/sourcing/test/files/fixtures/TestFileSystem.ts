
import nodePath from 'node:path';

import type { FileSystem } from '../../../src';

export type TestFileSystemConfiguration =
{
    root: string;
    files: Record<string, string>; // Relative path -> content
    directories: string[]; // Relative paths
    unreadable: string[]; // Relative paths of files that exist, but cannot be read
    patterns: Record<string, string[]>; // Pattern -> relative paths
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

        for (const [path, content] of Object.entries(files))
        {
            this.#files.set(this.join(root, path), Buffer.from(content));
        }

        for (const path of directories)
        {
            this.#directories.add(this.join(root, path));
        }
    }

    async exists(path: string): Promise<boolean>
    {
        return this.#files.has(path) || this.#directories.has(path);
    }

    async glob(rootPath: string, pattern: string): Promise<string[]>
    {
        const paths = this.#configuration.patterns[pattern] ?? [];

        return paths.map(path => this.join(rootPath, path));
    }

    matchesGlob(path: string, pattern: string): boolean
    {
        const paths = this.#configuration.patterns[pattern] ?? [];

        return paths.includes(path);
    }

    isAbsolute(path: string): boolean
    {
        if (path.charAt(0) === '/') return true; // POSIX root on POSIX machines
        if (path.charAt(0) === '\\') return true; // POSIX root on Windows machines
        if (path.charAt(1) === ':') return true; // Windows root on any machine

        return false;
    }

    isDirectory(path: string): boolean
    {
        return this.#directories.has(path);
    }

    join(...paths: string[]): string
    {
        return nodePath.posix.join(...paths);
    }

    async read(path: string): Promise<Buffer>
    {
        const content = this.#files.get(path);

        if (content === undefined)
        {
            throw new Error(`Test file system has no file '${path}'`);
        }

        const relativePath = this.relative(this.#configuration.root, path);

        if (this.#configuration.unreadable.includes(relativePath))
        {
            // Mimics the Node.js error, which contains the absolute path
            throw new Error(`EACCES: permission denied, open '${path}'`);
        }

        return content;
    }

    resolve(path: string): string
    {
        return this.isAbsolute(path) ? path : this.join(this.#configuration.root, path);
    }

    relative(from: string, to: string): string
    {
        if (from.charAt(1) === ':' && to.charAt(1) === ':' && from.charAt(0) !== to.charAt(0))
        {
            // Windows paths, with a drive letter change
            // Node returns the 'to' path in this situation

            return to;
        }

        return nodePath.posix.relative(this.toPosixPath(from), this.toPosixPath(to));
    }

    toPosixPath(path: string): string
    {
        return path.replaceAll('\\', '/');
    }

    async mimeType(path: string): Promise<string | undefined>
    {
        const extension = nodePath.posix.extname(path);

        return this.#configuration.mimeTypes[extension];
    }

    async write(path: string, content: string): Promise<void>
    {
        this.#files.set(path, Buffer.from(content));
    }
}
