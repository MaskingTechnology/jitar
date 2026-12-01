
import InvalidVersionNumber from '../errors/InvalidVersionNumber';

import Version from '../models/Version';

const VERSION_EXPRESSION = /^\d+(?:\.\d+){0,2}$/;

export default class VersionParser
{
    parse(versionNumber: string): Version
    {
        const trimmedNumber = versionNumber.trim();

        if (trimmedNumber.length === 0)
        {
            return Version.DEFAULT;
        }

        if (VERSION_EXPRESSION.test(trimmedNumber) === false)
        {
            throw new InvalidVersionNumber(versionNumber);
        }

        const parts = trimmedNumber.split('.').map(part => Number.parseInt(part));

        // Larger numbers lose precision, so they can't be compared reliably
        if (parts.some(part => Number.isSafeInteger(part) === false))
        {
            throw new InvalidVersionNumber(versionNumber);
        }

        const [major, minor, patch] = parts;

        return new Version(major, minor, patch);
    }
}
