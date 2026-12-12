
const Files =
{
    MODULE_PATTERN: '**/*.js',
    RESOURCE_PATTERN: '**/*.json',
    SEGMENT_PATTERN: '**/*.json'
} as const;

type FilePattern = typeof Files[keyof typeof Files];

export default Files;
export type { FilePattern };
