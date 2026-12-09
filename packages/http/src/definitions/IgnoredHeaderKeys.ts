
// Includes the hop-by-hop headers (RFC 9110, section 7.6.1), which only apply to the incoming connection
// and make fetch reject the request when they are forwarded to a remote worker
const IgnoredHeaderKeys: string[] =
[
    'connection',
    'content-length',
    'accept-encoding',
    'user-agent',
    'keep-alive',
    'transfer-encoding',
    'te',
    'trailer',
    'upgrade',
    'proxy-connection',
    'expect'
] as const;

export default IgnoredHeaderKeys;
