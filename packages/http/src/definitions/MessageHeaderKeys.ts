
// The headers that describe a single HTTP message instead of the Jitar response it carries: the hop-by-hop
// headers (RFC 9110, section 7.6.1) and the framing of the body. They only apply to the connection they arrived on,
// so they are never passed on, and setting them on another response breaks its framing.
// Typed as a string list, so includes accepts any header name.
const MessageHeaderKeys: readonly string[] =
[
    'connection',
    'keep-alive',
    'transfer-encoding',
    'te',
    'trailer',
    'upgrade',
    'proxy-connection',
    'content-length',
    'content-encoding'
];

export default MessageHeaderKeys;
