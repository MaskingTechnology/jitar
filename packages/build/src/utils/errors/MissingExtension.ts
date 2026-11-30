
export default class MissingExtension extends Error
{
    constructor(filename: string)
    {
        super(`Filename '${filename}' does not have the '.js' extension`);
    }
}
