
const HeaderValues =
{
    NO_SNIFF: 'nosniff',
    NO_CACHE: 'no-cache',

    INFRA_SECURITY_POLICY: "default-src 'none'; frame-ancestors 'none'",

    APPLICATION_JSON: 'application/json',
    APPLICATION_STREAM: 'application/octet-stream'
} as const;

export default HeaderValues;
