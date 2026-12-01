
import Version from '../../../src/models/Version';

export const VERSIONS =
{
    DEFAULT: Version.DEFAULT,
    ACTUAL: new Version(1, 2, 3),
    EQUAL: new Version(1, 2, 3),
    GREATER: new Version(10, 2, 3),
    LESSER: new Version(1, 1, 3),
    HIGHER_PATCH: new Version(1, 2, 4),
    LOWER_PATCH: new Version(1, 2, 2)
};
