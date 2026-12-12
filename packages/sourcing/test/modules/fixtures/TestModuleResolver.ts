
import type ModuleResolver from '../../../src/modules/interfaces/ModuleResolver';

// Resolves the modules relative to a base URL, without validating the path.

export default class TestModuleResolver implements ModuleResolver
{
    readonly #baseUrl: string;

    constructor(baseUrl: string)
    {
        this.#baseUrl = baseUrl;
    }

    resolve(specifier: string): string
    {
        return new URL(specifier, this.#baseUrl).href;
    }
}
