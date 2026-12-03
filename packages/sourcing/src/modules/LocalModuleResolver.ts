
import { pathToFileURL } from 'node:url';

import type FileManager from '../files/FileManager';

import type ModuleResolver from './interfaces/ModuleResolver';

export default class LocalModuleResolver implements ModuleResolver
{
    readonly #fileManager: FileManager;

    constructor(fileManager: FileManager)
    {
        this.#fileManager = fileManager;
    }

    resolve(specifier: string): string
    {
        // Specifiers starting with '/' are relative to the root of the file manager
        // (the application root), not to the root of the file system.

        const absolutePath = specifier.startsWith('/')
            ? this.#fileManager.getAbsolutePath(`.${specifier}`)
            : this.#fileManager.getAbsolutePath(specifier);

        // Characters with a meaning in a URL ('#', '?', '%') must be escaped.
        return pathToFileURL(absolutePath).href;
    }
}
