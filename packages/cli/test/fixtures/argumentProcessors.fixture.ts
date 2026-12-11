
import ArgumentProcessor from '../../src/ArgumentProcessor';

import { ARGUMENTS } from './arguments.fixture';

export const ARGUMENT_PROCESSORS =
{
    GENERAL: new ArgumentProcessor(ARGUMENTS.GENERAL),
    NO_COMMAND: new ArgumentProcessor(ARGUMENTS.NO_COMMAND),
    ABOUT: new ArgumentProcessor(ARGUMENTS.ABOUT),
    HELP: new ArgumentProcessor(ARGUMENTS.HELP),
    HELP_BUILD: new ArgumentProcessor(ARGUMENTS.HELP_BUILD)
};
