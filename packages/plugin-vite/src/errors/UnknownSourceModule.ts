
export default class UnknownSourceModule extends Error
{
    constructor(filename: string)
    {
        super(`Source module '${filename}' is not part of the Jitar application. Make sure it is compiled to the 'source' folder of the Jitar configuration, or add it to 'build.ignore' to include its original code in the client. Restart the dev server afterwards`);
    }
}
