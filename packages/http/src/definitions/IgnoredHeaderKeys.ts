
import MessageHeaderKeys from './MessageHeaderKeys';

// The message headers only apply to the incoming connection and make fetch reject the request when they are
// forwarded to a remote worker. Their content encoding is included, because the body parser has already decoded
// the body: forwarding it would make the worker decode the plain body again.
// The other headers are set by fetch itself for the forwarded request.
const IgnoredHeaderKeys: readonly string[] =
[
    ...MessageHeaderKeys,
    'accept-encoding',
    'user-agent',
    'expect'
];

export default IgnoredHeaderKeys;
