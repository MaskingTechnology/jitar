
import ExportKinds from './definitions/ExportKinds';

import type ESExportSpecifier from './ESExportSpecifier';
import ESStatement from './ESStatement';

export default class ESExport extends ESStatement
{
    specifiers: ESExportSpecifier[];
    from: string | undefined;

    constructor(specifiers: ESExportSpecifier[], from: string | undefined)
    {
        super();

        this.specifiers = specifiers;
        this.from = from;
    }

    // Specifiers are found by the name the module exports them as
    hasSpecifier(exported: string): boolean
    {
        return this.specifiers.some(specifier => specifier.exported === exported);
    }

    getSpecifier(exported: string): ESExportSpecifier | undefined
    {
        return this.specifiers.find(specifier => specifier.exported === exported);
    }

    clone(): ESExport
    {
        const specifiers = this.specifiers.map(specifier => specifier.clone());

        return new ESExport(specifiers, this.from);
    }

    toString(): string
    {
        const namespace = this.specifiers.find(specifier => specifier.kind === ExportKinds.NAMESPACE);

        if (namespace !== undefined)
        {
            // A namespace re-export can't be placed within braces (export * [as name] from 'module').
            return `export ${namespace.toString()} from '${this.from}';`;
        }

        const specifiers = this.specifiers.map(specifier => specifier.toString());
        const postfix = this.from !== undefined ? ` from '${this.from}'` : '';

        return `export {${specifiers.join(',')}}${postfix};`;
    }
}
