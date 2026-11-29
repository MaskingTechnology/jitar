
import path from 'node:path';

import type { FileSystem } from '@jitar/sourcing';

export default class MemoryFileSystem implements FileSystem
{
    readonly #root: string;
    readonly #files = new Map<string, string>();

    constructor(root: string)
    {
        this.#root = path.posix.normalize(root);
    }

    // The written files are stored relative to the root, so the
    // tests can compare them with the module filenames.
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
        return this.#files.has(this.relative(this.#root, location));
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
        return false;
    }

    join(...paths: string[]): string
    {
        return path.posix.join(...paths);
    }

    async read(location: string): Promise<Buffer>
    {
        return Buffer.from(this.#files.get(this.relative(this.#root, location)) ?? '');
    }

    resolve(location: string): string
    {
        return path.posix.resolve(location);
    }

    relative(from: string, to: string): string
    {
        return path.posix.relative(from, to);
    }

    normalize(location: string): string
    {
        return location.replaceAll('\\', '/');
    }

    async mimeType(location: string): Promise<string | undefined>
    {
        return undefined;
    }

    async write(location: string, content: string): Promise<void>
    {
        const filename = this.relative(this.#root, location);

        this.#files.set(filename, content);
    }
}
