
import { pathToFileURL } from 'node:url';

import type FileManager from '../files/FileManager';

import type ModuleLocator from './interfaces/ModuleLocator';

export default class LocalModuleLocator implements ModuleLocator
{
    readonly #fileManager: FileManager;

    constructor(fileManager: FileManager)
    {
        this.#fileManager = fileManager;
    }

    locate(filename: string): string
    {
        // Specifiers starting with '/' are relative to the root of the file manager
        // (the application root), not to the root of the file system.

        const location = filename.startsWith('/')
            ? this.#fileManager.getAbsoluteLocation(`.${filename}`)
            : this.#fileManager.getAbsoluteLocation(filename);

        // Characters with a meaning in a URL ('#', '?', '%') must be escaped.
        return pathToFileURL(location).href;
    }
}
