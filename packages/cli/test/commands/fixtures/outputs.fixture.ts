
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
    ''
];

export const OUTPUTS =
{
    COMMAND_LIST: commandList,
    SIMPLE_DETAILS: simpleDetails,
    COMPLEX_DETAILS: complexDetails
};
