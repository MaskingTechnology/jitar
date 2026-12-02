
import ImportKinds from './definitions/ImportKinds';

import type ESImportSpecifier from './ESImportSpecifier';
import ESStatement from './ESStatement';

export default class ESImport extends ESStatement
{
    specifiers: ESImportSpecifier[];
    from: string;

    constructor(specifiers: ESImportSpecifier[], from: string)
    {
        super();

        this.specifiers = specifiers;
        this.from = from;
    }

    // Specifiers are found by the name they are bound to in the importing module
    hasSpecifier(local: string): boolean
    {
        return this.specifiers.some(specifier => specifier.local === local);
    }

    getSpecifier(local: string): ESImportSpecifier | undefined
    {
        return this.specifiers.find(specifier => specifier.local === local);
    }

    clone(): ESImport
    {
        const specifiers = this.specifiers.map(specifier => specifier.clone());

        return new ESImport(specifiers, this.from);
    }

    toString(): string
    {
        if (this.specifiers.length === 0)
        {
            return `import '${this.from}';`;
        }

        // The default import comes first, and can be combined with either a namespace import
        // or a list of named imports (import name, * as all from 'module' / import name, {a} from 'module').

        const defaults = this.specifiers.filter(specifier => specifier.kind === ImportKinds.DEFAULT);
        const namespaces = this.specifiers.filter(specifier => specifier.kind === ImportKinds.NAMESPACE);
        const named = this.specifiers.filter(specifier => specifier.kind === ImportKinds.NAMED);

        const clauses = [...defaults, ...namespaces].map(specifier => specifier.toString());

        if (named.length > 0)
        {
            clauses.push(`{${named.map(specifier => specifier.toString()).join(',')}}`);
        }

        return `import ${clauses.join(',')} from '${this.from}';`;
    }
}
