
import type { Request } from 'jitar';

const TRUST_KEY = process.env.TRUST_KEY;

// Workers add their trust key to the calls they make to other workers. A client can
// send this header too, so always check its value and not only if it's present.

export default function isTrusted(request: Request): boolean
{
    return TRUST_KEY !== undefined
        && request.getHeader('X-Jitar-Trust-Key') === TRUST_KEY;
}
