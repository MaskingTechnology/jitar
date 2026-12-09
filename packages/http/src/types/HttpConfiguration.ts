
type HttpConfiguration =
{
    readonly port?: string;
    readonly bodyLimit?: number;
    readonly proxied?: boolean;
};

export default HttpConfiguration;
