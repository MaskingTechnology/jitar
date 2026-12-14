
const commandList =
[
    '\njitar <command>\n',
    'Available commands:',
    '  help       Shows all available commands (this message).',
    '  about      Shows information about Jitar.',
    '  version    Shows the installed version of Jitar.',
    '  init       Initializes a new Jitar project from a template.',
    '  build      Builds the application (creates segment bundles).',
    '  start      Starts a server with the configured service.',
    '\nFor the options per command, use:',
    '  jitar help [command]\n'
];

const buildDetails =
[
    '\nBuilds the application (creates segment bundles).\n',
    'Options:',
    '  --env-file     Path to the environment file (optional - no default value)',
    '  --config       Path to the configuration file (optional - default: jitar.json)',
    '  --log-level    Level of logging [info, debug, warn, error, fatal] (optional - default: info)',
    ''
];

export const OUTPUTS =
{
    COMMAND_LIST: commandList,
    BUILD_DETAILS: buildDetails
};
