
// named: export { local as exported } (with from: the local name is the name in the source module)
// namespace: export * from 'module' or export * as exported from 'module'
export type ExportKind = 'named' | 'namespace';

export default class ESExportSpecifier
{
    readonly kind: ExportKind;

    // The exported binding (or the name in the source module for a re-export), undefined for a namespace export
    local: string | undefined;

    // The name the module exports it as, undefined for a namespace export without a name (export * from)
    exported: string | undefined;

    constructor(kind: ExportKind, local: string | undefined, exported: string | undefined)
    {
        this.kind = kind;
        this.local = local;
        this.exported = exported;
    }

    clone(): ESExportSpecifier
    {
        return new ESExportSpecifier(this.kind, this.local, this.exported);
    }

    toString(): string
    {
        if (this.kind === 'namespace')
        {
            return this.exported !== undefined ? `* as ${this.exported}` : '*';
        }

        return this.local === this.exported
            ? `${this.local}`
            : `${this.local} as ${this.exported}`;
    }
}
