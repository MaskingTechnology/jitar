
import nodePath from 'node:path';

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
        this.#root = nodePath.posix.normalize(root);

        this.#files = new Map(Object.entries(files).map(([filename, content]) => [nodePath.posix.normalize(filename), content]));
        this.#directories = new Set(directories.map(directory => nodePath.posix.normalize(directory)));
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

    async exists(path: string): Promise<boolean>
    {
        return this.#files.has(this.#makeRelative(path));
    }

    async glob(rootPath: string, pattern: string): Promise<string[]>
    {
        return [];
    }

    matchesGlob(path: string, pattern: string): boolean
    {
        return false;
    }

    isAbsolute(path: string): boolean
    {
        return nodePath.posix.isAbsolute(path);
    }

    isDirectory(path: string): boolean
    {
        return this.#directories.has(this.#makeRelative(path));
    }

    join(...paths: string[]): string
    {
        return nodePath.posix.join(...paths);
    }

    async read(path: string): Promise<Buffer>
    {
        return Buffer.from(this.#files.get(this.#makeRelative(path)) ?? '');
    }

    resolve(path: string): string
    {
        // The path is always joined with the root before being
        // resolved, so it is always absolute.

        return nodePath.posix.resolve(path);
    }

    relative(from: string, to: string): string
    {
        return nodePath.posix.relative(from, to);
    }

    toPosixPath(path: string): string
    {
        // Mirrors the LocalFileSystem: only replaces the Windows path separator.

        return path.replaceAll('\\', '/');
    }

    async mimeType(path: string): Promise<string | undefined>
    {
        return undefined;
    }

    async write(path: string, content: string): Promise<void>
    {
        this.#files.set(this.#makeRelative(path), content);
    }

    #makeRelative(path: string): string
    {
        return nodePath.posix.relative(this.#root, path);
    }
}
