
import ArgumentProcessor from '../../src/ArgumentProcessor';

import { ARGUMENTS } from './arguments.fixture';

export const ARGUMENT_PROCESSORS =
{
    GENERAL: new ArgumentProcessor(ARGUMENTS.GENERAL),
    SPACED_OPTIONS: new ArgumentProcessor(ARGUMENTS.SPACED_OPTIONS),
    NO_COMMAND: new ArgumentProcessor(ARGUMENTS.NO_COMMAND),
    ABOUT: new ArgumentProcessor(ARGUMENTS.ABOUT),
    HELP: new ArgumentProcessor(ARGUMENTS.HELP),
    HELP_BUILD: new ArgumentProcessor(ARGUMENTS.HELP_BUILD),
    HELP_UNKNOWN_OPTION: new ArgumentProcessor(ARGUMENTS.HELP_UNKNOWN_OPTION)
};
