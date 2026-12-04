
export default class IdGenerator
{
    generate(): string
    {
        // The global Web Crypto API instead of node:crypto, because this package is part of the browser bundle
        return globalThis.crypto.randomUUID();
    }
}
