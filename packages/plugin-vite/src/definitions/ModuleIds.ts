
// The \0 prefix is the Vite convention for virtual modules

const ModuleIds =
{
    JITAR: 'jitar',
    CLIENT: 'jitar/client',
    BUNDLE: 'jitar-bundle',
    RESOLVED_BUNDLE: '\0jitar-bundle',
    SEGMENT_PREFIX: 'segment:',
    RESOLVED_SEGMENT_PREFIX: '\0segment:'
} as const;

export default ModuleIds;
