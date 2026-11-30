
import { APPLICATIONS as MODULE_APPLICATIONS } from '../../module/fixtures';

export const APPLICATIONS =
{
    // Contains segmented modules and the bank segment
    SEGMENTED: MODULE_APPLICATIONS.SINGLE_SEGMENT,

    // Contains a module that can't be written to the target location
    INVALID: MODULE_APPLICATIONS.INVALID
};
