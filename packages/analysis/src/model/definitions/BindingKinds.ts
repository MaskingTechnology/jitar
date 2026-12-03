
// Discriminates the bindings of the ESBindingPattern union
const BindingKinds =
{
    IDENTIFIER: 'identifier',
    ARRAY: 'array',
    OBJECT: 'object',
    REST: 'rest'
} as const;

type BindingKind = typeof BindingKinds[keyof typeof BindingKinds];

export default BindingKinds;
export type { BindingKind };
