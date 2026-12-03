

import type { File, FileManager, FileReader } from './files';
import type { Module, ImportManager, ModuleImporter } from './modules';

export default abstract class SourcingManager implements FileReader, ModuleImporter
{
    readonly #fileManager: FileManager;
    readonly #importManager: ImportManager;

    constructor(fileManager: FileManager, importManager: ImportManager)
    {
        this.#fileManager = fileManager;
        this.#importManager = importManager;
    }

    get fileManager() { return this.#fileManager; }

    get importManager() { return this.#importManager; }

    async glob(...patterns: string[]): Promise<string[]>
    {
        const paths = await Promise.all(patterns.map(pattern => this.#fileManager.glob(pattern)));

        // A file can match multiple patterns, but must be returned only once.
        const uniquePaths = new Set(paths.flat());

        return [...uniquePaths].map(path => this.#fileManager.getRelativePath(path));
    }

    exists(path: string): Promise<boolean>
    {
        return this.#fileManager.exists(path);
    }

    read(path: string): Promise<File>
    {
        return this.#fileManager.read(path);
    }

    import(specifier: string): Promise<Module>
    {
        return this.#importManager.import(specifier);
    }

    abstract fork(path: string): SourcingManager;
}
