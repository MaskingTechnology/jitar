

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

    async filter(...patterns: string[]): Promise<string[]>
    {
        const files = await Promise.all(patterns.map(pattern => this.#fileManager.filter(pattern)));

        // A file can match multiple patterns, but must be returned only once.
        const uniqueFiles = new Set(files.flat());

        return [...uniqueFiles].map(file => this.#fileManager.getRelativeLocation(file));
    }

    exists(filename: string): Promise<boolean>
    {
        return this.#fileManager.exists(filename);
    }

    read(filename: string): Promise<File>
    {
        return this.#fileManager.read(filename);
    }

    import(filename: string): Promise<Module>
    {
        return this.#importManager.import(filename);
    }

    abstract fork(location: string): SourcingManager;
}
