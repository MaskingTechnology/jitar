
import type Implementation from './Implementation';
import type Version from './Version';

export default class Procedure
{
    readonly #fqn: string;
    readonly #implementations = new Map<string, Implementation>();

    constructor(fqn: string)
    {
        this.#fqn = fqn;
    }

    get fqn() { return this.#fqn; }

    get public(): boolean
    {
        const implementations = [...this.#implementations.values()];

        return implementations.some(implementation => implementation.public);
    }

    get protected(): boolean
    {
        const implementations = [...this.#implementations.values()];

        return implementations.some(implementation => implementation.protected);
    }

    addImplementation(implementation: Implementation): this
    {
        // Keyed by the version number, so adding an existing version replaces its implementation
        this.#implementations.set(implementation.version.toString(), implementation);

        return this;
    }

    getImplementation(version: Version): Implementation | undefined
    {
        const exactImplementation = this.#implementations.get(version.toString());

        return exactImplementation ?? this.#selectClosestLowerImplementation(version);
    }

    #selectClosestLowerImplementation(version: Version): Implementation | undefined
    {
        let selectedImplementation: Implementation | undefined = undefined;

        for (const implementation of this.#implementations.values())
        {
            const implementationVersion = implementation.version;

            if (implementationVersion.greater(version))
            {
                continue;
            }

            if (selectedImplementation === undefined || selectedImplementation.version.less(implementationVersion))
            {
                selectedImplementation = implementation;
            }
        }

        return selectedImplementation;
    }
}
