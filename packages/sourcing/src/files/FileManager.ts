
import InvalidPath from './errors/InvalidPath';
import FileNotFound from './errors/FileNotFound';
import FileNotRead from './errors/FileNotRead';

import type FileReader from './interfaces/FileReader';
import type FileSystem from './interfaces/FileSystem';

import File from './models/File';

const DEFAULT_MIME_TYPE = 'application/octet-stream';

export default class FileManager implements FileReader
{
    readonly #rootPath: string;
    readonly #fileSystem: FileSystem;

    constructor(fileSystem: FileSystem, path: string, root = '')
    {
        const joinedPath = fileSystem.join(root, path);
        const rootPath = fileSystem.resolve(joinedPath);

        this.#rootPath = fileSystem.toPosixPath(rootPath);
        this.#fileSystem = fileSystem;
    }

    toPosixPath(path: string): string
    {
        return this.#fileSystem.toPosixPath(path);
    }

    // This method must be used by every function that needs to access
    // the file system. This ensures that the path is always validated
    // and prevents access to files outside of the root path.
    getAbsolutePath(path: string): string
    {
        const joinedPath = this.#fileSystem.isAbsolute(path) ? path : this.#fileSystem.join(this.#rootPath, path);
        const resolvedPath = this.#fileSystem.resolve(joinedPath);
        const absolutePath = this.toPosixPath(resolvedPath);

        this.#validatePath(absolutePath, path);

        return absolutePath;
    }

    getRelativePath(path: string): string
    {
        const absolutePath = this.getAbsolutePath(path);
        const relativePath = this.#fileSystem.relative(this.#rootPath, absolutePath);

        return this.toPosixPath(relativePath);
    }

    async getType(path: string): Promise<string>
    {
        const absolutePath = this.getAbsolutePath(path);
        const type = await this.#fileSystem.mimeType(absolutePath);

        return type ?? DEFAULT_MIME_TYPE;
    }

    async getContent(path: string): Promise<Buffer>
    {
        const absolutePath = this.getAbsolutePath(path);

        // Do NOT use the absolute path in the error messages,
        // as it may contain sensitive information.

        if (await this.#fileSystem.exists(absolutePath) === false)
        {
            throw new FileNotFound(path);
        }

        if (this.#fileSystem.isDirectory(absolutePath))
        {
            throw new FileNotFound(path);
        }

        try
        {
            return await this.#fileSystem.read(absolutePath);
        }
        catch
        {
            throw new FileNotRead(path);
        }
    }

    async exists(path: string): Promise<boolean>
    {
        const absolutePath = this.getAbsolutePath(path);

        return this.#fileSystem.exists(absolutePath);
    }

    isDirectory(path: string): boolean
    {
        const absolutePath = this.getAbsolutePath(path);

        return this.#fileSystem.isDirectory(absolutePath);
    }

    async read(path: string): Promise<File>
    {
        const [type, content] = await Promise.all([
            this.getType(path),
            this.getContent(path)
        ]);

        return new File(path, type, content);
    }

    async write(path: string, content: string): Promise<void>
    {
        const absolutePath = this.getAbsolutePath(path);

        return this.#fileSystem.write(absolutePath, content);
    }

    async glob(pattern: string): Promise<string[]>
    {
        const posixPattern = this.toPosixPath(pattern);

        const paths = await this.#fileSystem.glob(this.#rootPath, posixPattern);
        const posixPaths = paths.map(path => this.toPosixPath(path));

        // A pattern can point outside the root (e.g. '../**/*.js'),
        // so the results outside the root are dropped.
        return posixPaths.filter(path => this.#isInsideRoot(path));
    }

    async globWithIgnores(pattern: string, ignorePatterns: string[]): Promise<string[]>
    {
        const allPaths = await this.glob(pattern);

        const ignoreGlobs = ignorePatterns.map(pattern => this.glob(pattern));
        const ignoredPaths = await Promise.all(ignoreGlobs);
        const ignoredSet = new Set(ignoredPaths.flat());

        return allPaths.filter(path => ignoredSet.has(path) === false);
    }

    matchesGlob(path: string, patterns: string[]): boolean
    {
        const relativePath = this.getRelativePath(path);

        return patterns.some(pattern => this.#fileSystem.matchesGlob(relativePath, this.toPosixPath(pattern)));
    }

    #validatePath(absolutePath: string, path: string): void
    {
        // The original path is only needed for the error message. This
        // ensures that the error message does not contain sensitive
        // information.

        if (this.#isInsideRoot(absolutePath) === false)
        {
            throw new InvalidPath(path);
        }
    }

    #isInsideRoot(absolutePath: string): boolean
    {
        const relativePath = this.#fileSystem.relative(this.#rootPath, absolutePath);
        const posixPath = this.toPosixPath(relativePath);

        if (posixPath === '..' || posixPath.startsWith('../'))
        {
            // Escaping the root

            return false;
        }

        if (this.#fileSystem.isAbsolute(posixPath))
        {
            // Different root (e.g. a different drive letter in Windows)

            return false;
        }

        return true;
    }
}
