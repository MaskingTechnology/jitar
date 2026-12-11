
const IgnoredHeaderKeys: readonly string[] =
[
    'connection',
    'keep-alive',
    'transfer-encoding',
    'te',
    'trailer',
    'upgrade',
    'proxy-connection',
    'content-length',
    'content-encoding',
    'accept-encoding',
    'user-agent',
    'expect'
];

export default IgnoredHeaderKeys;
