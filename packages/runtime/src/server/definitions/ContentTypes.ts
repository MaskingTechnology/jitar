
const ContentTypes =
{
    NULL: 'application/null',
    UNDEFINED: 'application/undefined',
    BOOLEAN: 'application/boolean',
    NUMBER: 'application/number',
    JSON: 'application/json',
    TEXT: 'text/plain'
} as const;

type Keys = keyof typeof ContentTypes;
type ContentType = typeof ContentTypes[Keys];

export default ContentTypes;
export type { ContentType };
