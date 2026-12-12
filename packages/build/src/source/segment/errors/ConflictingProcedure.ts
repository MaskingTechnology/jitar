
export default class ConflictingProcedure extends Error
{
    constructor(fqn: string, segmentName: string, otherSegmentName: string)
    {
        super(`Procedure '${fqn}' has different implementations in segment '${segmentName}' and segment '${otherSegmentName}'`);
    }
}
