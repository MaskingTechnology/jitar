
import path from 'node:path';

import { VALUES } from './values.fixture';

const commandList =
[
    '\njitar <command>\n',
    'Available commands:',
    '  simple     Command without options.',
    '  complex    Command with options.',
    '\nFor the options per command, use:',
    '  jitar help [command]\n'
];

const simpleDetails =
[
    '\nCommand without options.\n',
    'No options available.\n'
];

const complexDetails =
[
    '\nCommand with options.\n',
    'Options:',
    '  --required    Required option (required)',
    '  --optional    Optional option (optional - no default value)',
    '  --default     Option with default (optional - default: value)',
    '  --falsy       Option with falsy default (optional - default: 0)',
    ''
];

// The project path uses the separator of the platform
const defaultProjectPath = path.join(VALUES.DEFAULT_LOCATION, VALUES.PROJECT_NAME);
const locatedProjectPath = path.join(VALUES.LOCATION, VALUES.PROJECT_NAME);

// The sourcing manager uses POSIX paths, also on Windows
const targetPath = path.resolve(VALUES.TARGET_PATH).replaceAll(path.win32.sep, path.posix.sep);

const initStarted = `Initializing project '${VALUES.PROJECT_NAME}' with '${VALUES.TEMPLATE_NAME}' template.`;
const initNextSteps = `SUCCESS! Run the following commands to continue:\ncd ${defaultProjectPath}\nnpm install\nnpm run build\nnpm run standalone`;
const initNextStepsWithLocation = `SUCCESS! Run the following commands to continue:\ncd ${locatedProjectPath}\nnpm install\nnpm run build\nnpm run standalone`;

export const OUTPUTS =
{
    INIT_STARTED: initStarted,
    INIT_NEXT_STEPS: initNextSteps,
    INIT_NEXT_STEPS_WITH_LOCATION: initNextStepsWithLocation,
    COMMAND_LIST: commandList,
    SIMPLE_DETAILS: simpleDetails,
    COMPLEX_DETAILS: complexDetails,
    TARGET_PATH: targetPath
};
