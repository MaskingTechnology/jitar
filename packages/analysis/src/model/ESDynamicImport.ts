
import type ESExpression from './ESExpression';
import ESImport from './ESImport';

export default class ESDynamicImport extends ESImport
{
    // The code that uses the result of the import (e.g. .then(module => module.run()))
    chain: ESExpression | undefined;

    constructor(from: string, chain: ESExpression | undefined = undefined)
    {
        // Dynamic imports load the whole module, so they have no specifiers
        super([], from);

        this.chain = chain;
    }

    clone(): ESDynamicImport
    {
        return new ESDynamicImport(this.from, this.chain?.clone());
    }

    toString(): string
    {
        const chain = this.chain?.toString(false) ?? '';

        return `import('${this.from}')${chain};`;
    }
}
