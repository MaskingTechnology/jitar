
const BASE64_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

export default class Base64Converter
{
    isValid(base64: string): boolean
    {
        return BASE64_PATTERN.test(base64);
    }

    encode(bytes: Uint8Array): string
    {
        const binary = Array.from(bytes, byte => String.fromCodePoint(byte)).join('');

        return btoa(binary);
    }

    decode(base64: string): Uint8Array<ArrayBuffer>
    {
        return Uint8Array.from(atob(base64), character => character.codePointAt(0) as number);
    }
}
