
import ModuleNotLoaded from './errors/ModuleNotLoaded';
import type ModuleImporter from './interfaces/ModuleImporter';
import type ModuleResolver from './interfaces/ModuleResolver';
import type Module from './types/Module';

export default class ImportManager implements ModuleImporter
{
    readonly #moduleResolver: ModuleResolver;

    constructor(moduleResolver: ModuleResolver)
    {
        this.#moduleResolver = moduleResolver;
    }

    async import(specifier: string): Promise<Module>
    {
        const url = this.#moduleResolver.resolve(specifier);

        try
        {
            // We must await here to catch and translate the error.

            return await import(url);
        }
        catch (error: unknown)
        {
            // Do NOT use the URL in the error message, as it may contain
            // sensitive information. The cause keeps the details for logging.
            throw new ModuleNotLoaded(specifier, error);
        }
    }
}
