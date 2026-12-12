
export default class ConflictingImplementation extends Error
{
    constructor(filename: string, importKey: string, segmentName: string, otherSegmentName: string)
    {
        super(`Implementation '${importKey}' of module '${filename}' has a different name, version or access in segment '${segmentName}' and segment '${otherSegmentName}'`);
    }
}
