
export default class TrustKeyComparer
{
    // Compares every character, without stopping at the first difference, so the code itself
    // doesn't reveal how much of a guessed key is right. It is not guaranteed to be constant-time:
    // the JavaScript engine can still optimize it into data-dependent timing.
    // Written by hand, because node:crypto's timingSafeEqual is not available in the browser.
    equals(first?: string, second?: string): boolean
    {
        if (first === undefined || second === undefined)
        {
            return first === second;
        }

        const length = Math.max(first.length, second.length);

        let difference = first.length ^ second.length;

        for (let index = 0; index < length; index++)
        {
            // Past the end of the shorter key, charCodeAt gives NaN, which the bitwise operator turns into 0
            difference |= first.charCodeAt(index) ^ second.charCodeAt(index);
        }

        return difference === 0;
    }
}
