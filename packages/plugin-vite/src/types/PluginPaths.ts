
type PluginPaths =
{
    vite: {
        input?: string;
        output?: string;
        assetOutput?: string;
    };
    project: {
        root?: string;
        source?: string;
    };
    jitar: {
        input?: string;
        output?: string;
    };
};

export default PluginPaths;
