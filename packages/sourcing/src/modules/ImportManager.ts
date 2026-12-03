
import ModuleNotLoaded from './errors/ModuleNotLoaded';
import type ModuleImporter from './interfaces/ModuleImporter';
import type ModuleLocator from './interfaces/ModuleLocator';
import type Module from './types/Module';

export default class ImportManager implements ModuleImporter
{
    readonly #moduleLocator: ModuleLocator;

    constructor(moduleLocator: ModuleLocator)
    {
        this.#moduleLocator = moduleLocator;
    }

    async import(filename: string): Promise<Module>
    {
        const location = this.#moduleLocator.locate(filename);
        
        try
        {
            // We must await here to catch and translate the error.

            return await import(location);
        }
        catch (error: unknown)
        {
            // Do NOT use the location in the error message, as it may contain
            // sensitive information. The cause keeps the details for logging.
            throw new ModuleNotLoaded(filename, error);
        }
    }
}
