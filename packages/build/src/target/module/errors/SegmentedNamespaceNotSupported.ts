
export default class SegmentedNamespaceNotSupported extends Error
{
    constructor(filename: string, segmentedFilename: string)
    {
        super(`Module '${filename}' uses a namespace of segmented module '${segmentedFilename}', which is not supported`);
    }
}
