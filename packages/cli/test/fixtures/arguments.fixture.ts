
// The first two arguments are always the node executable and the script path
const general = ['node', 'script', 'command', 'key=value', 'flag', ' spaced = value ', 'separated=a=b', 'empty='];
// Options with the value as the next argument, an option followed by another option, a plain argument
// followed by another plain argument (neither takes a value), and an option as the last argument
const spacedOptions = ['node', 'script', 'command', '--option', 'value', ' --padded ', ' value ', '--flag', '--assigned=value', 'plain', 'other', '--last'];
const noCommand = ['node', 'script'];
const about = ['node', 'script', 'about'];
const version = ['node', 'script', 'version'];
const unknown = ['node', 'script', 'unknown'];
const inheritedKey = ['node', 'script', 'constructor'];
const versionFlag = ['node', 'script', '--version'];
const versionShortFlag = ['node', 'script', '-v'];
const helpFlag = ['node', 'script', '--help'];
const helpShortFlag = ['node', 'script', '-h'];
const help = ['node', 'script', 'help'];
const helpBuild = ['node', 'script', 'help', 'build'];
const helpUnknownOption = ['node', 'script', 'help', '--verbose=true'];

export const ARGUMENTS =
{
    GENERAL: general,
    SPACED_OPTIONS: spacedOptions,
    NO_COMMAND: noCommand,
    ABOUT: about,
    VERSION: version,
    UNKNOWN: unknown,
    INHERITED_KEY: inheritedKey,
    VERSION_FLAG: versionFlag,
    VERSION_SHORT_FLAG: versionShortFlag,
    HELP_FLAG: helpFlag,
    HELP_SHORT_FLAG: helpShortFlag,
    HELP: help,
    HELP_BUILD: helpBuild,
    HELP_UNKNOWN_OPTION: helpUnknownOption
};
