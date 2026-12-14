
type HttpConfiguration =
{
    readonly port?: number;
    readonly bodyLimit?: number;
    readonly proxied?: boolean;
    readonly fileCacheControl?: string;
    readonly rpcCacheControl?: string;
};

export default HttpConfiguration;
