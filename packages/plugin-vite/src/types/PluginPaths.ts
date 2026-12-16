
type PluginPaths =
{
    readonly vite: {
        readonly input: string;
    };
    readonly project: {
        readonly root: string;
        readonly source: string;
    };
};

export default PluginPaths;
