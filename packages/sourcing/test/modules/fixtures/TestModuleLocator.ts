
import type ModuleLocator from '../../../src/modules/interfaces/ModuleLocator';

// Locates the modules relative to a base URL, without validating the location.

export default class TestModuleLocator implements ModuleLocator
{
    readonly #baseUrl: string;

    constructor(baseUrl: string)
    {
        this.#baseUrl = baseUrl;
    }

    locate(filename: string): string
    {
        return new URL(filename, this.#baseUrl).href;
    }
}
