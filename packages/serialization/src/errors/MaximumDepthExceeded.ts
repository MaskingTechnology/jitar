
export default class MaximumDepthExceeded extends Error
{
    constructor(maximumDepth: number)
    {
        super(`Maximum depth of '${maximumDepth}' exceeded`);
    }
}
