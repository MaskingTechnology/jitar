
const VariableKinds =
{
    CONST: 'const',
    LET: 'let',
    VAR: 'var'
} as const;

type VariableKind = typeof VariableKinds[keyof typeof VariableKinds];

export default VariableKinds;
export type { VariableKind };
