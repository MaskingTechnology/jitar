
// Includes the hop-by-hop headers (RFC 9110, section 7.6.1), which only apply to the incoming connection
// and make fetch reject the request when they are forwarded to a remote worker.
// The content encoding is included, because the body parser has already decoded the body: forwarding it would
// make the worker decode the plain body again.
const IgnoredHeaderKeys: readonly string[] =
[
    'connection',
    'content-length',
    'content-encoding',
    'accept-encoding',
    'user-agent',
    'keep-alive',
    'transfer-encoding',
    'te',
    'trailer',
    'upgrade',
    'proxy-connection',
    'expect'
];

export default IgnoredHeaderKeys;
