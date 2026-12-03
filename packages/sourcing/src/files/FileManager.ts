
import InvalidLocation from './errors/InvalidLocation';
import FileNotFound from './errors/FileNotFound';
import FileNotRead from './errors/FileNotRead';

import type FileReader from './interfaces/FileReader';
import type FileSystem from './interfaces/FileSystem';

import File from './models/File';

const DEFAULT_MIME_TYPE = 'application/octet-stream';

export default class FileManager implements FileReader
{
    readonly #rootLocation: string;
    readonly #fileSystem: FileSystem;

    constructor(fileSystem: FileSystem, location: string, root = '')
    {
        const joinedLocation = fileSystem.join(root, location);
        const rootLocation = fileSystem.resolve(joinedLocation);
        
        this.#rootLocation = fileSystem.normalize(rootLocation);
        this.#fileSystem = fileSystem;
    }

    normalizeLocation(location: string): string
    {
        return this.#fileSystem.normalize(location);
    }

    // This method must be used by every function that needs to access
    // the file system. This ensures that the path is always validated
    // and prevents access to files outside of the base location.
    getAbsoluteLocation(filename: string): string
    {
        const location = this.#fileSystem.isAbsolute(filename) ? filename : this.#fileSystem.join(this.#rootLocation, filename);
        const absoluteLocation = this.#fileSystem.resolve(location);
        const normalizedLocation = this.normalizeLocation(absoluteLocation);

        this.#validateLocation(normalizedLocation, filename);

        return normalizedLocation;
    }

    getRelativeLocation(filename: string): string
    {
        const absoluteLocation = this.getAbsoluteLocation(filename);
        const relativeLocation = this.#fileSystem.relative(this.#rootLocation, absoluteLocation);

        return this.normalizeLocation(relativeLocation);
    }

    async getType(filename: string): Promise<string>
    {
        const location = this.getAbsoluteLocation(filename);
        const type = await this.#fileSystem.mimeType(location);
        
        return type ?? DEFAULT_MIME_TYPE;
    }

    async getContent(filename: string): Promise<Buffer>
    {
        const location = this.getAbsoluteLocation(filename);

        // Do NOT use the location in the error messages,
        // as it may contain sensitive information.

        if (await this.#fileSystem.exists(location) === false)
        {
            throw new FileNotFound(filename);
        }

        if (this.#fileSystem.isDirectory(location))
        {
            throw new FileNotFound(filename);
        }

        try
        {
            return await this.#fileSystem.read(location);
        }
        catch
        {
            throw new FileNotRead(filename);
        }
    }

    async exists(filename: string): Promise<boolean>
    {
        const location = this.getAbsoluteLocation(filename);

        return this.#fileSystem.exists(location);
    }

    isDirectory(filename: string): boolean
    {
        const location = this.getAbsoluteLocation(filename);

        return this.#fileSystem.isDirectory(location);
    }

    async read(filename: string): Promise<File>
    {
        const [type, content] = await Promise.all([
            this.getType(filename),
            this.getContent(filename)
        ]);

        return new File(filename, type, content);
    }

    async write(filename: string, content: string): Promise<void>
    {
        const location = this.getAbsoluteLocation(filename);
        
        return this.#fileSystem.write(location, content);
    }

    async copy(source: string, destination: string): Promise<void>
    {
        const sourceLocation = this.getAbsoluteLocation(source);
        const destinationLocation = this.getAbsoluteLocation(destination);

        return this.#fileSystem.copy(sourceLocation, destinationLocation);
    }

    async delete(filename: string): Promise<void>
    {
        const location = this.getAbsoluteLocation(filename);

        return this.#fileSystem.delete(location);
    }

    async filter(pattern: string): Promise<string[]>
    {
        const normalizedPattern = this.normalizeLocation(pattern);

        const filenames = await this.#fileSystem.filter(this.#rootLocation, normalizedPattern);
        const normalizedFilenames = filenames.map(filename => this.normalizeLocation(filename));

        // A pattern can point outside the root (e.g. '../**/*.js'),
        // so the results outside the root are dropped.
        return normalizedFilenames.filter(filename => this.#isInsideRoot(filename));
    }

    async filterWithIgnores(pattern: string, ignorePatterns: string[]): Promise<string[]>
    {
        const allFilenames = await this.filter(pattern);

        const ignoreFilters = ignorePatterns.map(pattern => this.filter(pattern));
        const ignoredFilenames = await Promise.all(ignoreFilters);
        const ignoredSet = new Set(ignoredFilenames.flat());

        return allFilenames.filter(filename => ignoredSet.has(filename) === false);
    }

    #validateLocation(location: string, filename: string): void
    {
        // The filename is only needed for the error message. This
        // ensures that the error message does not contain sensitive
        // information.

        if (this.#isInsideRoot(location) === false)
        {
            throw new InvalidLocation(filename);
        }
    }

    #isInsideRoot(location: string): boolean
    {
        const relativePath = this.#fileSystem.relative(this.#rootLocation, location);
        const normalizedPath = this.normalizeLocation(relativePath);

        if (normalizedPath === '..' || normalizedPath.startsWith('../'))
        {
            // Escaping the root

            return false;
        }

        if (this.#fileSystem.isAbsolute(normalizedPath))
        {
            // Different root (e.g. a different drive letter in Windows)

            return false;
        }

        return true;
    }
}
