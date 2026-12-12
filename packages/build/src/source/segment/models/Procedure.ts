
import type Implementation from './Implementation';

export default class Procedure
{
    readonly #fqn: string;
    readonly #implementations: Implementation[];

    constructor(fqn: string, implementations: Implementation[] = [])
    {
        this.#fqn = fqn;
        this.#implementations = implementations;
    }

    get fqn() { return this.#fqn; }

    get implementations() { return this.#implementations; }

    hasImplementation(version: string): boolean
    {
        return this.#implementations.some(implementation => implementation.version === version);
    }

    addImplementation(implementation: Implementation): void
    {
        this.#implementations.push(implementation);
    }

    isSame(other: Procedure): boolean
    {
        return this.#fqn === other.fqn
            && this.#implementations.length === other.implementations.length
            && this.#implementations.every(implementation => other.implementations.some(otherImplementation => implementation.isSame(otherImplementation)));
    }
}
