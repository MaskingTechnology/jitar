
import ModuleNotLoaded from './errors/ModuleNotLoaded';
import type ModuleResolver from './interfaces/ModuleResolver';

export default class RemoteModuleResolver implements ModuleResolver
{
    // This is a placeholder class because remote module loading
    // is currently not allowed due to security reasons.

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    constructor(url: string)
    {
        // This constructor is intentionally empty.
        // In case we ever want to allow remote module loading,
        // we need the URL to be passed in.
    }

    resolve(specifier: string): string
    {
        throw new ModuleNotLoaded(specifier, 'Remote module loading is not allowed');
    }
}
