
import ImportKinds, { type ImportKind } from './definitions/ImportKinds';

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
        this.imported = kind === ImportKinds.DEFAULT ? DEFAULT_NAME : imported;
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
            case ImportKinds.DEFAULT:
                return this.local;

            case ImportKinds.NAMESPACE:
                return `* as ${this.local}`;

            case ImportKinds.NAMED:
                return this.imported === this.local
                    ? this.local
                    : `${this.imported} as ${this.local}`;
        }
    }
}
