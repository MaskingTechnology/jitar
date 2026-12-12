
const Defaults =
{
    PORT_NUMBER: '3000',
    BODY_LIMIT: 1024 * 200, // 200 KB
    PROXIED: true,
    FILE_CACHE_CONTROL: 'public, max-age=86400',
    RPC_CACHE_CONTROL: 'no-cache'
} as const;

export default Defaults;
