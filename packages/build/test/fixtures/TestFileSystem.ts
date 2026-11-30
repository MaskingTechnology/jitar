
import path from 'node:path';

import type { FileSystem } from '@jitar/sourcing';

// In-memory file system shared by the tests. All files and directories are
// stored relative to the root, so the tests can compare them with the
// module filenames.
export default class TestFileSystem implements FileSystem
{
    readonly #root: string;
    readonly #files: Map<string, string>;
    readonly #directories: Set<string>;

    constructor(root: string, files: Record<string, string> = {}, directories: readonly string[] = [])
    {
        this.#root = path.posix.normalize(root);

        this.#files = new Map(Object.entries(files).map(([filename, content]) => [path.posix.normalize(filename), content]));
        this.#directories = new Set(directories.map(directory => path.posix.normalize(directory)));
    }

    get filenames() { return [...this.#files.keys()].sort(); }

    getContent(filename: string): string | undefined
    {
        return this.#files.get(filename);
    }

    clear(): void
    {
        this.#files.clear();
    }

    async copy(source: string, destination: string): Promise<void>
    {
        // Not used by the tests.
    }

    async delete(location: string): Promise<void>
    {
        // Not used by the tests.
    }

    async exists(location: string): Promise<boolean>
    {
        return this.#files.has(this.#makeRelative(location));
    }

    async filter(location: string, pattern: string): Promise<string[]>
    {
        return [];
    }

    isAbsolute(location: string): boolean
    {
        return path.posix.isAbsolute(location);
    }

    isDirectory(location: string): boolean
    {
        return this.#directories.has(this.#makeRelative(location));
    }

    join(...paths: string[]): string
    {
        return path.posix.join(...paths);
    }

    async read(location: string): Promise<Buffer>
    {
        return Buffer.from(this.#files.get(this.#makeRelative(location)) ?? '');
    }

    resolve(location: string): string
    {
        // The location is always joined with the root before being
        // resolved, so it is always absolute.

        return path.posix.resolve(location);
    }

    relative(from: string, to: string): string
    {
        return path.posix.relative(from, to);
    }

    normalize(location: string): string
    {
        // Mirrors the LocalFileSystem: only replaces the Windows path separator.

        return location.replaceAll('\\', '/');
    }

    async mimeType(location: string): Promise<string | undefined>
    {
        return undefined;
    }

    async write(location: string, content: string): Promise<void>
    {
        this.#files.set(this.#makeRelative(location), content);
    }

    #makeRelative(location: string): string
    {
        return path.posix.relative(this.#root, location);
    }
}
