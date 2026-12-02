
const ImportKinds =
{
    NAMED: 'named', // import { imported as local } (also { default as local })
    DEFAULT: 'default', // import local
    NAMESPACE: 'namespace' // import * as local
} as const;

type ImportKind = typeof ImportKinds[keyof typeof ImportKinds];

export default ImportKinds;
export type { ImportKind };
