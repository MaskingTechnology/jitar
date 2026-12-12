
import Version from '../../../src/models/Version';

export const VERSIONS =
{
    DEFAULT: Version.DEFAULT,
    ACTUAL: new Version(1, 2, 3),
    MAJOR: new Version(1, 0, 0),
    MAJOR_MINOR: new Version(1, 2, 0)
};
