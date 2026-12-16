
type PluginConfig =
{
    projectRoot: string;
    sourceRoot: string;
    configurationFile?: string;
    environmentFile?: string;
    jitarUrl: string;
    segments?: string[];
    middleware?: string[];
};

export default PluginConfig;
