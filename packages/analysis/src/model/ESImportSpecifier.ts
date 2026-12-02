
// named: import { imported as local } (also { default as local })
// default: import local
// namespace: import * as local
export type ImportKind = 'named' | 'default' | 'namespace';

const DEFAULT_NAME = 'default';

export default class ESImportSpecifier
{
    readonly kind: ImportKind;

    // The name exported by the source module, undefined for a namespace import (all exports)
    imported: string | undefined;

    // The name of the binding in the importing module
    local: string;

    constructor(kind: ImportKind, imported: string | undefined, local: string)
    {
        this.kind = kind;
        this.imported = kind === 'default' ? DEFAULT_NAME : imported;
        this.local = local;
    }

    clone(): ESImportSpecifier
    {
        return new ESImportSpecifier(this.kind, this.imported, this.local);
    }

    toString(): string
    {
        switch (this.kind)
        {
            case 'default':
                return this.local;

            case 'namespace':
                return `* as ${this.local}`;

            case 'named':
                return this.imported === this.local
                    ? this.local
                    : `${this.imported} as ${this.local}`;
        }
    }
}
