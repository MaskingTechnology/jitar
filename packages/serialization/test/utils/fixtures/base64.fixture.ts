
// Every possible byte value, and its base64 (as Node.js' Buffer encodes it)
const allBytes = Uint8Array.from({ length: 256 }, (_, index) => index);
const allBytesBase64 = Buffer.from(allBytes).toString('base64');

// Large enough to break a String.fromCharCode(...bytes) spread (the argument limit)
const largeBytes = new Uint8Array(1024 * 1024).fill(42);
const largeBytesBase64 = Buffer.from(largeBytes).toString('base64');

const emptyBytes = new Uint8Array(0);

const validBase64 = ['', 'AQ==', 'AQI=', 'AQID', allBytesBase64];

// Strictly padded base64 only, because atob accepts all of these and silently decodes them
const invalidBase64 = ['AQ', 'A%Q=', 'AQ= =', ' AQ==', 'AQ==\n', 'A-_=', 'AQ=A'];

export const BASE64 =
{
    ALL_BYTES: allBytes,
    ALL_BYTES_BASE64: allBytesBase64,
    LARGE_BYTES: largeBytes,
    LARGE_BYTES_BASE64: largeBytesBase64,
    EMPTY_BYTES: emptyBytes,
    VALID: validBase64,
    INVALID: invalidBase64
};
