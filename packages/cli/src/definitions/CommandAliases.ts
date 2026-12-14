
// The flags most users try first, mapped to the command they mean.
// A Map, so an inherited object key like 'constructor' never counts as an alias.
const CommandAliases = new Map<string, string>(
[
    ['--help', 'help'],
    ['-h', 'help'],
    ['--version', 'version'],
    ['-v', 'version']
]);

export default CommandAliases;
