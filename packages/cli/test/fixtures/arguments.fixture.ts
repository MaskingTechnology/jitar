
// The first two arguments are always the node executable and the script path
const general = ['node', 'script', 'command', 'key=value', 'flag', ' spaced = value ', 'separated=a=b', 'empty='];
const noCommand = ['node', 'script'];
const about = ['node', 'script', 'about'];
const help = ['node', 'script', 'help'];
const helpBuild = ['node', 'script', 'help', 'build'];

export const ARGUMENTS =
{
    GENERAL: general,
    NO_COMMAND: noCommand,
    ABOUT: about,
    HELP: help,
    HELP_BUILD: helpBuild
};
