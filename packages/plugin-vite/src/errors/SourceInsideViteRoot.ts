
export default class SourceInsideViteRoot extends Error
{
    constructor(sourceRoot: string, viteRoot: string)
    {
        super(`The source root '${sourceRoot}' can't be the same as, or inside, the Vite root '${viteRoot}'. Set the Vite root to the folder of the client app inside the source root (for example 'src/app')`);
    }
}
