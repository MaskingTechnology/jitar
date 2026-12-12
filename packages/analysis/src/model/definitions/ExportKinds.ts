
const ExportKinds =
{
    NAMED: 'named', // export { local as exported } (with from: the local name is the name in the source module)
    NAMESPACE: 'namespace' // export * from 'module' or export * as exported from 'module'
} as const;

type ExportKind = typeof ExportKinds[keyof typeof ExportKinds];

export default ExportKinds;
export type { ExportKind };
